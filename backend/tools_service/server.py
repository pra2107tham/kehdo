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

from . import booking, knowledge, rail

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
    booking.create_booking,
    booking.cancel_preview,
    booking.cancel_booking,
    booking.list_tickets,
    booking.ticket_status,
    knowledge.ask_knowledge,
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


@mcp.custom_route("/healthz", methods=["GET"])
async def healthz(request: Request) -> JSONResponse:
    return JSONResponse(
        {
            "ok": True,
            "tools": len(await mcp.list_tools()),
            "stations": len(rail.stations.STATIONS),
            "trains": len(rail._TRAINS),
        }
    )


def main() -> None:
    mcp.run(
        transport="streamable-http",
        host=os.getenv("KEHDO_TOOLS_HOST", "127.0.0.1"),
        port=int(os.getenv("KEHDO_TOOLS_PORT", "9100")),
    )


if __name__ == "__main__":
    main()
