"""Tool and skill names in one place (AGENTS.md §9 — renaming is one change).

The data-tool names must match the function names in `tools.py`, because ADK
derives a tool's name from its function. `selfcheck()` in tools.py asserts that.
"""

# UI
UI_REPLY = "ui_reply"

# Data tools (rail)
FIND_STATIONS = "find_stations"
SEARCH_TRAINS = "search_trains"
CHECK_AVAILABILITY = "check_availability"
GET_FARE = "get_fare"

# Data tools (booking)
CREATE_BOOKING = "create_booking"
CANCEL_PREVIEW = "cancel_preview"
CANCEL_BOOKING = "cancel_booking"
LIST_TICKETS = "list_tickets"
TICKET_STATUS = "ticket_status"
LIST_PASSENGERS = "list_passengers"  # served by the tools service over MCP

# Knowledge
ASK_KNOWLEDGE = "ask_knowledge"

# Skills — these are the folder names under gateway/skills/
SKILL_TRAIN_SEARCH = "train-search"
SKILL_BOOKING = "booking"
SKILL_CANCEL_REFUND = "cancel-refund"
SKILL_REPLY_FORMAT = "reply-format"

# The two money actions, which need a confirm_token (AGENTS.md §3.5)
GUARDED_TOOLS = (CREATE_BOOKING, CANCEL_BOOKING)
