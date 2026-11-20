"""The tools service: everything the agent can actually do.

Split the way AGENTS.md §4 names it — rail, booking, knowledge — behind one
MCP endpoint in server.py. The gateway reaches these over MCP, never by
importing them, so this can move to its own container unchanged.
"""
