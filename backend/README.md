# Kehdo backend

`gateway/` is the agent-gateway: one WebSocket per user, Google ADK `run_live`
behind it. `docs/02-agent-architecture.md` is the source of truth for the agent.

The data tools in `gateway/tools.py` are **stubs** with hardcoded Mumbai ->
Tirupati data. They carry the same names and signatures as the real MCP tools,
so the `tools` service replaces them by swapping the toolset in `agent.py`.

## Run it

    cp .env.example .env     # put your AI Studio key in GOOGLE_API_KEY
    uv run uvicorn gateway.main:api --reload --port 8000

    curl localhost:8000/healthz

Then connect a WebSocket to `ws://localhost:8000/ws/voice?user=demo&lang=hi`.
The frame protocol is documented at the top of `gateway/main.py`.

## What it does today

Spoken Hindi in, booked ticket out, on stub data. Measured end to end through
`WS /ws/voice`:

    0.0s  USER    मुंबई से तिरुपति का टिकट चाहिए, कल के लिए
    3.6s  load_skill(train-search), find_stations(Mumbai), find_stations(Tirupati), ui_reply
          SCREEN[single_choice] मुंबई में किस स्टेशन से ट्रेन चाहिए?  (+ All Mumbai stations)
    9.4s  search_trains x6 (CSMT, LTT, DR, BDTS, TNA, KYN), ui_reply
          SCREEN[list] 4 trains, deduped, by departure
   15.1s  load_skill(booking), check_availability x2, get_fare x2, ui_reply
   20.6s  SCREEN review: Confirm and Pay ₹2210
   22.5s  create_booking -> PNR    (only after the confirm tap)

## Checks

    uv run python -m gateway.ui       # ui_reply validation
    uv run python -m gateway.tools    # stub data + the confirm-token guard
    uv run python -m gateway.agent    # tool schemas, NON_BLOCKING, skills load

## Layout

    gateway/
      main.py            FastAPI + WS /ws/voice, event forwarding
      agent.py           the Agent: model, prompt, tools, skills, RunConfig
      ui.py              ui_reply — the only path to the user's screen
      tools.py           STUB data tools + the confirm-token guard
      names.py           every tool and skill name (AGENTS.md §9)
      prompts/system.md  goal, persona, language rules, guardrails
      skills/            train-search, booking, cancel-refund, reply-format
