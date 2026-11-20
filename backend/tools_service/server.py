"""The tools service: one MCP endpoint plus the REST the app needs.

    MCP   http://host:9100/mcp        every tool the agent can call
    REST  POST /api/confirm-token     mints the token that unlocks money

Two faces on one process, as AGENTS.md §4 describes. The agent reaches the
tools over MCP; the gateway calls the REST endpoint when the user taps Confirm,
because the token has to be minted where create_booking will check it.
"""

from __future__ import annotations

import os

from mcp.server.mcpserver import MCPServer
from starlette.requests import Request
from starlette.responses import JSONResponse

from . import booking, knowledge, passengers, rail

mcp = MCPServer(
    name="kehdo-tools",
    instructions="Indian Railways search, booking and rule lookup for Kehdo.",
)

# Registered explicitly rather than by decorator so the modules stay plain
# functions: importable, testable, and callable without a server running.
for fn in (
    rail.find_stations,
    rail.search_trains,
    rail.check_availability,
    rail.get_fare,
    rail.train_info,
    rail.live_status,
    booking.create_booking,
    booking.cancel_preview,
    booking.cancel_booking,
    booking.list_tickets,
    booking.ticket_status,
    knowledge.ask_knowledge,
    passengers.list_passengers,
    passengers.save_passenger,
    passengers.remove_passenger,
):
    mcp.add_tool(fn)


@mcp.custom_route("/api/confirm-token", methods=["POST"])
async def confirm_token(request: Request) -> JSONResponse:
    """The user tapped Confirm. Mint the single-use token that unlocks money.

    The model cannot reach this: it is the whole point of the guard
    (AGENTS.md §3.5). Only a real tap in the app gets here.
    """
    return JSONResponse({"confirm_token": booking.issue_confirm_token()})


@mcp.custom_route("/api/tickets", methods=["GET"])
async def tickets(request: Request) -> JSONResponse:
    """The user's tickets, for screens the agent is not driving.

    The tap UI and the voice agent have to agree about what the user owns —
    a booking made by voice must be the ticket the ticket screen shows.
    """
    return JSONResponse(booking.list_tickets(request.query_params.get("user", "me")))


# /healthz is answered by Google's frontend on *.run.app and never
# reaches the container, so the check lives at /health.
@mcp.custom_route("/health", methods=["GET"])
async def health(request: Request) -> JSONResponse:
    return JSONResponse(
        {
            "ok": True,
            "tools": len(await mcp.list_tools()),
            "stations": len(rail.stations.STATIONS),
            "trains": len(rail._TRAINS),
        }
    )


# The tap screens read the same data the agent does, over plain REST — a train
# the user taps must be the train the agent would have found.
def _json(fn):
    async def route(request: Request) -> JSONResponse:
        return JSONResponse(fn(request))
    route.__name__ = fn.__name__
    return route


mcp.custom_route("/api/train", methods=["GET"])(
    _json(lambda r: rail.train_info(r.query_params.get("train_no", "")))
)
mcp.custom_route("/api/live", methods=["GET"])(
    _json(lambda r: rail.live_status(r.query_params.get("train_no", "")))
)
mcp.custom_route("/api/pnr", methods=["GET"])(
    _json(lambda r: booking.ticket_status(r.query_params.get("pnr", "")))
)
mcp.custom_route("/api/passengers", methods=["GET"])(
    _json(lambda r: passengers.list_passengers(r.query_params.get("user", "me")))
)
mcp.custom_route("/api/stations", methods=["GET"])(
    _json(lambda r: rail.find_stations(r.query_params.get("q", "")))
)


@mcp.custom_route("/api/book", methods=["POST"])
async def book(request: Request) -> JSONResponse:
    """Spend the token the gateway minted and book for real."""
    b = await request.json()
    return JSONResponse(booking.create_booking(
        b.get("train_no", ""), b.get("date", ""), b.get("travel_class", ""),
        b.get("passengers", []), b.get("confirm_token", ""),
    ))


@mcp.custom_route("/api/cancel", methods=["POST"])
async def cancel(request: Request) -> JSONResponse:
    """Spend the token the gateway minted and cancel for real."""
    body = await request.json()
    return JSONResponse(
        booking.cancel_booking(body.get("pnr", ""), body.get("confirm_token", ""))
    )


@mcp.custom_route("/api/passengers/save", methods=["POST"])
async def save_passenger(request: Request) -> JSONResponse:
    body = await request.json()
    return JSONResponse(passengers.save_passenger(**body))


@mcp.custom_route("/api/passengers/remove", methods=["POST"])
async def remove_passenger(request: Request) -> JSONResponse:
    body = await request.json()
    return JSONResponse(passengers.remove_passenger(**body))


mcp.custom_route("/api/cancel-preview", methods=["GET"])(
    _json(lambda r: booking.cancel_preview(r.query_params.get("pnr", "")))
)
mcp.custom_route("/api/trains", methods=["GET"])(
    _json(lambda r: rail.search_trains(
        r.query_params.get("from", ""), r.query_params.get("to", ""),
        r.query_params.get("date", ""),
    ))
)


def main() -> None:
    # Locally this stays on the loopback, because nothing outside the laptop
    # has any business calling it. A container hands us PORT and expects us on
    # every interface, so the platform can reach us.
    in_container = "PORT" in os.environ
    mcp.run(
        transport="streamable-http",
        host=os.getenv("KEHDO_TOOLS_HOST", "0.0.0.0" if in_container else "127.0.0.1"),
        port=int(os.getenv("PORT") or os.getenv("KEHDO_TOOLS_PORT", "9100")),
    )


if __name__ == "__main__":
    main()
