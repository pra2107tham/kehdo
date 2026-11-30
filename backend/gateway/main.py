"""agent-gateway: one WebSocket per user, ADK run_live behind it.

    WS /ws/voice?user=<id>&lang=hi[&session=<id>]

Pass `session` to carry on an earlier conversation: ADK replays that session's
events into the new live connection, so the agent still knows where the user is
going. The gateway sends {"type":"session","id":...} on connect — store it and
pass it back after a dropped socket.

App -> gateway
  binary frame            raw mic audio, 16-bit PCM, 16 kHz, mono
  {"type":"text","text":"..."}        typed instead of spoken
  {"type":"choice","value":"DR"}      the user tapped an option from a ui_reply
  {"type":"confirm"}                  the user tapped Confirm on the review
                                      screen; the gateway mints the
                                      confirm_token here and nowhere else

gateway -> app
  binary frame                        agent audio, 16-bit PCM, 24 kHz, mono
  {"type":"transcript","role":"user"|"agent","text":...,"partial":bool}
  {"type":"step","tool":"search_trains","detail":"DR -> TPTY"}   step chips
  {"type":"ui_reply","reply":{...}}   the screen (docs/01 §6)
  {"type":"status","value":"IN_PROGRESS"|"REQUIRES_ACTION"|"IDLE"}
  {"type":"interrupted"}              barge-in: drop queued audio
  {"type":"session","id":"..."}          sent once on connect; pass it back as
                                        ?session= to resume after a drop
  {"type":"error","message":...}
"""

from __future__ import annotations

import asyncio
import contextlib
import json
import logging
import os
from pathlib import Path
from typing import Any, Iterator

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Request, WebSocket, WebSocketDisconnect
from fastapi.responses import FileResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles
from google.adk.agents.live_request_queue import LiveRequestQueue
from google.adk.events import Event
from google.adk.runners import Runner
from google.adk.sessions import InMemorySessionService
from google.genai import types

import httpx

from . import agent, names
from .ui import passengers_of, pnr_of
from . import tools as data_tools

load_dotenv()
# uvicorn configures only its own loggers, so ours needs a handler or every
# log.info here goes nowhere.
logging.basicConfig(level=logging.INFO, format="%(levelname)s:     %(message)s")
log = logging.getLogger("kehdo.gateway")

# Sessions belong in Postgres (AGENTS.md §3.6). Without a database URL we keep
# them in memory, which is enough for one process on one laptop.
_db = os.getenv("KEHDO_DB_URL")
if _db:
    # needs google-adk[db]; the Postgres slice installs it
    from google.adk.sessions import DatabaseSessionService

    session_service = DatabaseSessionService(db_url=_db)
else:
    session_service = InMemorySessionService()

runner = Runner(app=agent.build_app(), session_service=session_service)
api = FastAPI(title="Kehdo agent-gateway")

# Gemini allows one live connection per session. A reconnect that opens a second
# one is refused with 1008 "session is already connected to an existing client",
# so a reload or a dropped socket would kill the conversation. One run per
# session: the new socket evicts the old one and waits for it to let go.
_runs: dict[str, tuple[asyncio.Task, LiveRequestQueue]] = {}


async def _evict(session_id: str) -> None:
    previous = _runs.pop(session_id, None)
    if not previous:
        return
    task, old_queue = previous
    old_queue.close()
    task.cancel()
    # cancelling `task` cancels the shield too, so this raises CancelledError —
    # a BaseException, which suppress(Exception) would let through and kill the
    # new socket mid-setup, leaving two live runs on one session.
    with contextlib.suppress(asyncio.CancelledError, Exception):
        await asyncio.wait_for(asyncio.shield(task), timeout=5)


@api.get("/health")
def health() -> dict[str, Any]:
    return {
        "ok": True,
        "model": agent.MODEL,
        "sessions": type(session_service).__name__,
        "skills": os.getenv("KEHDO_SKILL_MODE", "toolset"),
    }


# The tap screens read through the gateway so the app has one host to reach,
# and so the screens and the agent can never diverge onto different data.
_PROXIED = ("tickets", "train", "live", "pnr", "passengers", "stations", "trains",
            "cancel-preview")


@api.get("/api/{name}")
async def proxy(name: str, request: Request) -> Any:
    if name not in _PROXIED:
        raise HTTPException(404, f"no such endpoint: {name}")
    if not agent.TOOLS_URL:  # in-process fallback covers tickets only
        return data_tools.list_tickets(request.query_params.get("user", "me"))
    url = agent.TOOLS_URL.removesuffix("/mcp") + f"/api/{name}"
    async with httpx.AsyncClient(timeout=10, headers=agent.tools_headers()) as client:
        r = await client.get(url, params=dict(request.query_params))
    r.raise_for_status()
    return r.json()


@api.post("/api/passengers/{action}")
async def passenger_write(action: str, request: Request) -> Any:
    """Add or remove a saved traveller. Not money, so no confirm token."""
    if action not in ("save", "remove"):
        raise HTTPException(404, action)
    async with httpx.AsyncClient(timeout=10, headers=agent.tools_headers()) as client:
        r = await client.post(
            agent.TOOLS_URL.removesuffix("/mcp") + f"/api/passengers/{action}",
            json=await request.json(),
        )
    r.raise_for_status()
    return r.json()


@api.post("/api/book")
async def book(request: Request) -> Any:
    """Book from the tap UI. Same guard as the voice path: the token is minted
    here because the user tapped, and spent by the tools service."""
    async with httpx.AsyncClient(timeout=15, headers=agent.tools_headers()) as client:
        r = await client.post(
            agent.TOOLS_URL.removesuffix("/mcp") + "/api/book",
            json={**(await request.json()), "confirm_token": _mint_confirm_token()},
        )
    r.raise_for_status()
    return r.json()


@api.post("/api/cancel")
async def cancel(request: Request) -> Any:
    """Cancel a ticket from the tap UI.

    The same guard as the voice path: the token is minted here, because the
    user tapped, and spent by the tools service. Nothing cancels without it,
    and the screen says "cancelled" only when this returns CANCELLED.
    """
    pnr = (await request.json()).get("pnr", "")
    async with httpx.AsyncClient(timeout=10, headers=agent.tools_headers()) as client:
        r = await client.post(
            agent.TOOLS_URL.removesuffix("/mcp") + "/api/cancel",
            json={"pnr": pnr, "confirm_token": _mint_confirm_token()},
        )
    r.raise_for_status()
    return r.json()


@api.websocket("/ws/voice")
async def ws_voice(ws: WebSocket) -> None:
    await ws.accept()
    user_id = ws.query_params.get("user") or "demo"

    # A reconnect reuses the session, which is what carries the conversation:
    # ADK feeds the session's events into the new live connection as `contents`,
    # so the agent picks up mid-journey instead of asking everything again.
    session = None
    if resume := ws.query_params.get("session"):
        session = await session_service.get_session(
            app_name=agent.APP_NAME, user_id=user_id, session_id=resume
        )
        if session is None:
            log.warning("session %s not found, starting a new one", resume)
    session = session or await session_service.create_session(
        app_name=agent.APP_NAME,
        user_id=user_id,
        state={"lang": ws.query_params.get("lang", "hi")},
    )
    await _send(ws, {"type": "session", "id": session.id})
    await _evict(session.id)
    queue = LiveRequestQueue()
    pump = asyncio.create_task(_pump(ws, user_id, session.id, queue))
    _runs[session.id] = (pump, queue)
    try:
        while True:
            msg = await ws.receive()
            if msg["type"] == "websocket.disconnect":
                break
            if (audio := msg.get("bytes")) is not None:
                queue.send_realtime(types.Blob(data=audio, mime_type=agent.INPUT_MIME))
            elif msg.get("text"):
                _from_app(queue, msg["text"])
    except WebSocketDisconnect:
        pass
    finally:
        if _runs.get(session.id) == (pump, queue):
            del _runs[session.id]
        queue.close()
        pump.cancel()


def _mint_confirm_token() -> str:
    if not agent.TOOLS_URL:
        return data_tools.issue_confirm_token()
    url = agent.TOOLS_URL.removesuffix("/mcp") + "/api/confirm-token"
    r = httpx.post(url, timeout=5, headers=agent.tools_headers())
    r.raise_for_status()
    return r.json()["confirm_token"]


def _from_app(queue: LiveRequestQueue, raw: str) -> None:
    """Everything the user does with their hands arrives here as one JSON line."""
    try:
        msg = json.loads(raw)
    except json.JSONDecodeError:
        log.warning("ignoring non-JSON text frame")
        return

    kind = msg.get("type")
    value = str(msg.get("value", ""))
    if kind == "choice" and value.lower().startswith(("confirm", "yes")):
        # The agent renders the review as a single_choice whose Confirm option
        # is value "confirm". That tap is the money tap, so treat it as one —
        # otherwise the agent waits for a token the app never sends.
        #
        # Matched by prefix, not equality: the model names the option itself
        # and reaches for "CONFIRM_BOOKING" about as often as "CONFIRM". An
        # exact match turns that whim into a dead Confirm button.
        kind = "confirm"

    if kind == "text":
        text = msg.get("text", "")
    elif kind == "choice":
        # The value is a code the agent itself put in the ui_reply options.
        text = f"User tapped: {value}"
    elif kind == "confirm":
        # The one place a confirm_token is born: a real tap in the app
        # (AGENTS.md §4). The model is never able to call this. The token is
        # minted by the tools service, because that is the process whose
        # create_booking will check it.
        text = (
            "User tapped Confirm on the review screen. "
            f"confirm_token={_mint_confirm_token()}"
        )
    else:
        log.warning("unknown client message %r", kind)
        return

    if text:
        queue.send_content(types.Content(role="user", parts=[types.Part(text=text)]))


async def _pump(ws: WebSocket, user_id: str, session_id: str, queue: LiveRequestQueue) -> None:
    """Forward the ADK event stream to the app until the socket goes away."""
    # What this turn has said out loud, and whether it drew anything. The model
    # is told to finish every turn with a ui_reply and mostly does; when it does
    # not, the screen would simply never change.
    turn: dict[str, Any] = {"said": "", "shown": False, "people": []}
    try:
        async for event in runner.run_live(
            user_id=user_id,
            session_id=session_id,
            live_request_queue=queue,
            run_config=agent.run_config(),
        ):
            await _forward(ws, event, turn)
    except asyncio.CancelledError:
        raise
    except Exception as e:  # the model or the network died; tell the user, do not hang
        log.exception("run_live failed")
        await _send(ws, {"type": "error", "message": str(e)})


async def _forward(ws: WebSocket, event: Event, turn: dict[str, Any]) -> None:
    if (t := event.input_transcription) and t.text:
        await _send(ws, {"type": "transcript", "role": "user", "text": t.text,
                         "partial": not t.finished})
    if (t := event.output_transcription) and t.text:
        await _send(ws, {"type": "transcript", "role": "agent", "text": t.text,
                         "partial": not t.finished})
        if t.finished:
            log.info("SAID  %s", t.text)
            turn["said"] = t.text

    if event.content and event.author != "user":
        for part in event.content.parts or []:
            blob = part.inline_data
            if blob and blob.data and (blob.mime_type or "").startswith("audio/"):
                await ws.send_bytes(blob.data)

    for call in event.get_function_calls():
        await _send(ws, {"type": "step", "tool": call.name, "detail": _chip(call)})

    for resp in event.get_function_responses():
        if resp.name == names.CREATE_BOOKING and (pnr := pnr_of(resp.response)):
            # The ticket is the one screen the model keeps forgetting to draw.
            # The booking is not a reply, so it does not seal the turn — it
            # just opens the ticket, the way paying in the tap flow does.
            log.info("BOOKED %s", pnr)
            turn["shown"] = True  # the ticket is this turn's screen
            await _send(ws, {"type": "booked", "pnr": pnr})
            continue
        if resp.name == names.LIST_PASSENGERS:
            turn["people"] = passengers_of(resp.response)
            continue
        if resp.name != names.UI_REPLY:
            continue
        payload = resp.response or {}
        payload = payload.get("result", payload) if isinstance(payload, dict) else {}
        if payload.get("status") == "ok":
            reply = payload["reply"]
            log.info("SHOWN %s | %s", reply.get("text"),
                     [o.get("value") for o in reply.get("options") or []]
                     or [i.get("value") for i in reply.get("items") or []])
            turn["shown"] = True
            await _send(ws, {"type": "ui_reply", "reply": reply})
        else:
            # The tool already told the model what was wrong; it will retry.
            log.warning("ui_reply rejected: %s", payload.get("error"))

    if event.interrupted:
        await _send(ws, {"type": "interrupted"})
    if event.interaction_status:
        # Treat a turn as done on IDLE, not on turn_complete (AGENTS.md §6).
        status = event.interaction_status.value
        if status == "IDLE":
            if turn["said"] and not turn["shown"]:
                # The model asked for the passenger's name out loud and drew
                # nothing, so the last screen stayed up with its chips already
                # sealed and the booking looked stuck. Saying it is the one
                # thing it did not forget, so put that on screen.
                log.warning("UNDRAWN %s", turn["said"])
                await _send(ws, {"type": "ui_reply", "reply": _undrawn(
                    turn["said"], turn["people"], ws.query_params.get("lang", "hi"))})
            turn["said"], turn["shown"], turn["people"] = "", False, []
        await _send(ws, {"type": "status", "value": status})


_NEW_PASSENGER = {"hi": "नया यात्री जोड़िए", "mr": "नवीन प्रवासी जोडा"}


def _undrawn(said: str, people: list[dict], lang: str) -> dict:
    """What to draw for a turn the model only spoke. If it just looked up the
    saved passengers, they are what it was asking about, so make them tappable
    (ids are what the model itself picks with) instead of leaving bare text."""
    if not people:
        return {"type": "text", "text": said, "options": [], "items": []}
    options = [{"label": p.get("local") or p["name"], "value": p["id"]}
               for p in people if p.get("id") and p.get("name")]
    options.append({"label": _NEW_PASSENGER.get(lang, _NEW_PASSENGER["hi"]), "value": "new"})
    return {"type": "single_choice", "text": said, "options": options, "items": []}


def _chip(call: types.FunctionCall) -> str:
    """Short human line for a step chip: "DR -> TPTY", "Mumbai"."""
    args = call.args or {}
    for keys, sep in ((("from_code", "to_code"), " -> "), (("train_no", "travel_class"), " "),
                      (("query",), ""), (("question_en",), ""), (("name",), ""), (("pnr",), "")):
        if all(k in args for k in keys):
            return sep.join(str(args[k]) for k in keys)
    return ""


async def _send(ws: WebSocket, payload: dict[str, Any]) -> None:
    try:
        await ws.send_text(json.dumps(payload, ensure_ascii=False))
    except (WebSocketDisconnect, RuntimeError):
        pass  # socket closed mid-turn; the pump task is being cancelled anyway


# --- the installable build ---------------------------------------------------
# Sideloading the APK off a laptop over a cable is the slowest part of showing
# this to anyone, so the gateway hands it out too: one link, any phone.
_APK = Path(__file__).resolve().parent.parent / "dist" / "kehdo.apk"


# HEAD as well as GET: some download managers probe before fetching, and a
# 405 there stops the download before it starts.
@api.api_route("/apk", methods=["GET", "HEAD"], include_in_schema=False)
async def apk() -> StreamingResponse:
    """The standalone Android build, pointed at this same gateway.

    Streamed rather than a FileResponse on purpose: Cloud Run caps a response
    that carries a Content-Length, and this one is far over it. Yielding the
    file in chunks with no length makes uvicorn send it Transfer-Encoding:
    chunked, which Cloud Run streams without a size limit.
    """
    if not _APK.is_file():
        raise HTTPException(404, "no APK in this image")

    def chunks() -> Iterator[bytes]:
        with _APK.open("rb") as f:
            while block := f.read(1 << 20):
                yield block

    return StreamingResponse(
        chunks(),
        media_type="application/vnd.android.package-archive",
        headers={"Content-Disposition": 'attachment; filename="kehdo.apk"'},
    )


# --- the app itself ----------------------------------------------------------
# The browser build is served by the gateway that answers its calls, so the
# page, /api/* and /ws/voice are all one origin: no CORS, and one URL to hand
# to someone watching a demo. Registered last, so every API route above wins.
#
# Absent in development, where Metro serves the app instead.
_WEB = Path(__file__).resolve().parent.parent / "web"

if _WEB.is_dir():
    api.mount("/_expo", StaticFiles(directory=_WEB / "_expo"), name="expo")
    api.mount("/assets", StaticFiles(directory=_WEB / "assets"), name="assets")

    @api.get("/{path:path}", include_in_schema=False)
    async def web_app(path: str) -> FileResponse:
        """expo-router routes in the browser, so any non-file path is the page.

        Without this, a reload on /tickets is a 404 from a server that has
        never heard of the route.
        """
        f = _WEB / path
        return FileResponse(f if path and f.is_file() else _WEB / "index.html")
