"""The Kehdo agent: goal in the prompt, know-how in skills, small tools.

docs/02-agent-architecture.md. The agent object is deliberately thin — it is a
model, a system prompt and a tool list. Everything it knows how to *do* lives in
gateway/skills/, loaded on demand, so the prompt stays short.
"""

from __future__ import annotations

import os
import time
from pathlib import Path
from typing import Any, Optional

from google.adk.agents import Agent
from google.adk.agents.run_config import RunConfig, StreamingMode
from google.adk.apps.app import App
from google.adk.skills import load_skills_from_dir
from google.adk.tools.base_tool import BaseTool
from google.adk.tools.base_toolset import BaseToolset
from google.adk.tools.function_tool import FunctionTool
from google.adk.tools.mcp_tool import McpToolset, StreamableHTTPConnectionParams
from google.adk.tools.skill_toolset import SkillDiscoveryMode, SkillToolset
from google.genai import types

from . import tools as data_tools
from . import ui

APP_NAME = "kehdo"
HERE = Path(__file__).parent
SKILLS_DIR = HERE / "skills"
SYSTEM_PROMPT = (HERE / "prompts" / "system.md").read_text(encoding="utf-8")

# Fallback A from docs/01 §13 risk #1, now the default — and it is also what
# Google's own Live API model comparison calls "the default option for most
# low-latency voice agent experiences".
#
# gemini-3.8-live-extended-thinking does not call tools. Measured 20 Nov 2026 on
# an AI Studio key: it speaks the filler, spends 67-98 thinking tokens, reports
# interaction_status=IN_PROGRESS, then never emits tool_call — at thinking_level
# low, medium and high. At medium it ends with "I'm sorry, but a system error
# occurred while trying to get that information", so the failure is server-side,
# after the model decided to call. Reproduced outside ADK with a raw
# google-genai live loop using the declaration shape its own docs prescribe
# (OpenAPI `parameters` + behavior NON_BLOCKING + thinkingConfig), and with
# ADK's `parametersJsonSchema` shape: identical. So it is the endpoint, not our
# wiring. KEHDO_MODEL=gemini-3.8-live-extended-thinking retries it.
MODEL = os.getenv("KEHDO_MODEL", "gemini-3.8-live")

# Audio wire format (AGENTS.md §6): mic 16 kHz in, speaker 24 kHz out.
INPUT_MIME = "audio/pcm;rate=16000"
OUTPUT_SAMPLE_RATE = 24000


# Measured on 20 Nov 2026, same prompt and model, Mumbai -> Tirupati:
#   NON_BLOCKING  first screen 9.5s, train list 24.2s, and the model re-issued
#                 calls while results were still in flight — find_stations 5x
#                 for 2 places, search_trains 11x for 6 stations.
#   BLOCKING      first screen 3.1s, train list 8.9s, every tool called once.
# NON_BLOCKING was a hard requirement of the extended-thinking model; on
# gemini-3.8-live it is a choice, and this is the one that works. Revisit if a
# real tool gets slow enough that the user hears silence
# (KEHDO_TOOL_BEHAVIOR=NON_BLOCKING).
BEHAVIOR = types.Behavior[os.getenv("KEHDO_TOOL_BEHAVIOR", "BLOCKING")]


def _with_behavior(tool: BaseTool) -> BaseTool:
    tool.behavior = BEHAVIOR
    return tool


class _SkillToolset(SkillToolset):
    """SkillToolset whose generated tools (load_skill, ...) share the same behavior."""

    async def get_tools(self, readonly_context=None) -> list[BaseTool]:
        return [_with_behavior(t) for t in await super().get_tools(readonly_context)]


def _plain_skill_tools() -> list[Any]:
    """Fallback for risk #3 (docs/01 §13): skills as two ordinary tools.

    Used when KEHDO_SKILL_MODE=plain. Same SKILL.md files, same loader — only
    SkillToolset is out of the picture, in case it does not survive run_live.
    """
    skills = {s.frontmatter.name: s for s in load_skills_from_dir(SKILLS_DIR)}

    def list_skills() -> dict[str, Any]:
        """List the skills available to you, with what each one covers."""
        return {
            "skills": [
                {"name": n, "description": s.frontmatter.description}
                for n, s in skills.items()
            ]
        }

    def load_skill(name: str) -> dict[str, Any]:
        """Read one skill's instructions before you start that job.

        Args:
          name: The skill name from list_skills, e.g. "train-search".
        """
        skill = skills.get(name)
        if not skill:
            return {"error": f"no skill named {name!r}; call list_skills first"}
        return {"name": name, "instructions": skill.instructions}

    return [list_skills, load_skill]


def _skills() -> list[Any]:
    if os.getenv("KEHDO_SKILL_MODE", "toolset") == "plain":
        return _plain_skill_tools()
    return [
        _SkillToolset(
            load_skills_from_dir(SKILLS_DIR),
            # EAGER puts the skill catalogue in the system instruction, so the
            # model can load one on its first move. Measured: with LAZY it
            # skipped skills altogether and improvised the station question.
            discovery_mode=SkillDiscoveryMode.EAGER,
            # No skill ships a script, so run_skill_script would only ever fail.
            tool_filter=lambda tool, ctx=None: tool.name != "run_skill_script",
        )
    ]


def _thinking() -> Optional[types.GenerateContentConfig]:
    """Only the extended-thinking model takes a thinking level — and it demands one.

    Without it the session is refused: "Thinking level must be specified for this
    model". LOW per AGENTS.md §5. gemini-3.8-live reasons on its own and has no
    thinking_level control (docs/02 §14), so it gets no config at all.
    """
    if "extended-thinking" not in MODEL:
        return None
    return types.GenerateContentConfig(
        thinking_config=types.ThinkingConfig(thinking_level=types.ThinkingLevel.LOW)
    )


# The data tools live in the tools service and are reached over MCP, so the
# agent-gateway holds no railway logic at all (AGENTS.md §4). Set
# KEHDO_TOOLS_URL="" to fall back to the in-process stubs, which is handy when
# the tools service is not running.
TOOLS_URL = os.getenv("KEHDO_TOOLS_URL", "http://127.0.0.1:9100/mcp")

# Reaching the tools service: Cloud Run counts a request as internal only if it
# leaves through a VPC, and ours does not, so `--ingress internal` shut the
# gateway out along with the internet (a flat 404). The wall is IAM instead:
# the tools service accepts nothing without this token, which only a service
# account inside the project can mint.
#
# The dict is reused, not rebuilt, so refreshing it reaches the MCP toolset
# that was handed the same object.
#
_HEADERS: dict[str, str] = {}
_EXPIRES = 0.0


def tools_headers() -> dict[str, str]:
    """Bearer token for the tools service; empty when it is a local process."""
    global _EXPIRES
    if not TOOLS_URL.startswith("https://"):
        return _HEADERS
    if time.time() > _EXPIRES:
        import google.auth.transport.requests
        import google.oauth2.id_token

        _HEADERS["Authorization"] = "Bearer " + google.oauth2.id_token.fetch_id_token(
            google.auth.transport.requests.Request(), TOOLS_URL.removesuffix("/mcp")
        )
        _EXPIRES = time.time() + 2700  # the token itself lasts an hour
    return _HEADERS


class _McpToolset(McpToolset):
    """Same BLOCKING behaviour as every other tool (docs/02 §5)."""

    async def get_tools(self, readonly_context=None):  # type: ignore[override]
        # The agent is built once and the connection params copy the headers
        # dict, so the token minted at build time froze there: an hour later
        # every /mcp call 401'd and the agent ran with no tools at all, telling
        # people it could not find any trains. This object is shared with the
        # session manager, so refreshing it here reaches each new session.
        self._connection_params.headers.update(tools_headers())
        return [_with_behavior(t) for t in await super().get_tools(readonly_context)]


def _data_tools() -> list[Any]:
    if not TOOLS_URL:
        return [_with_behavior(FunctionTool(f)) for f in data_tools.ALL]
    return [_McpToolset(connection_params=StreamableHTTPConnectionParams(
        url=TOOLS_URL, headers=tools_headers()))]


def build_agent() -> Agent:
    """One agent: the ReAct loop is the model's, not ours (docs/01 §4)."""
    # ui_reply stays in the gateway: it is how the agent reaches this screen,
    # not something the tools service could answer.
    tools: list[Any] = [_with_behavior(FunctionTool(ui.ui_reply)), *_data_tools()]
    for item in _skills():
        tools.append(item if isinstance(item, BaseToolset) else _with_behavior(FunctionTool(item)))
    return Agent(
        name=APP_NAME,
        model=MODEL,
        instruction=SYSTEM_PROMPT,
        tools=tools,
        generate_content_config=_thinking(),
    )


def build_app() -> App:
    return App(name=APP_NAME, root_agent=build_agent())


def run_config() -> RunConfig:
    """Live session settings: audio both ways, transcripts, survive a reconnect."""
    return RunConfig(
        streaming_mode=StreamingMode.BIDI,
        response_modalities=[types.Modality.AUDIO],
        # Transcripts drive the chat bubbles and the turn log (AGENTS.md §10).
        input_audio_transcription=types.AudioTranscriptionConfig(),
        output_audio_transcription=types.AudioTranscriptionConfig(),
        # A dropped WebSocket resumes instead of starting the journey again.
        # transparent=True is Vertex-only (the AI Studio backend rejects the
        # session outright), so this is handle-based: the server sends a
        # resumption handle, we pass it back as `handle` on reconnect.
        session_resumption=types.SessionResumptionConfig(),
        # Long voice sessions outlive the 131k window (docs/02 §9.1).
        context_window_compression=types.ContextWindowCompressionConfig(
            sliding_window=types.SlidingWindow()
        ),
    )


def _required(decl) -> list[str]:
    if decl.parameters is not None:
        return list(decl.parameters.required or [])
    return list((decl.parameters_json_schema or {}).get("required", []))


async def selfcheck() -> None:
    agent = build_agent()
    decls = {}
    for t in agent.tools:
        if isinstance(t, BaseToolset):
            got = await t.get_tools()
        else:
            got = [t]
        for tool in got:
            assert tool.behavior == BEHAVIOR, tool.name
            decl = tool._get_declaration()
            assert decl is not None, tool.name
            decls[tool.name] = decl

    # every tool the architecture lists, plus the skill tools
    from . import names
    for want in (names.UI_REPLY, names.FIND_STATIONS, names.SEARCH_TRAINS,
                 names.CREATE_BOOKING, names.ASK_KNOWLEDGE, "load_skill"):
        assert want in decls, (want, sorted(decls))
    # EAGER discovery lists the skills in the system instruction instead, so
    # there is no list_skills tool, and nothing can run a script.
    assert "list_skills" not in decls and "run_skill_script" not in decls

    # ui_reply's nested option/item models must survive schema generation, or the
    # model gets a tool it cannot fill in. Pydantic args come out as
    # parameters_json_schema ($defs + $ref); plain args as parameters.
    reply_schema = decls[names.UI_REPLY].parameters_json_schema
    assert set(reply_schema["properties"]) == {"type", "text", "options", "items"}
    assert sorted(reply_schema["required"]) == ["text", "type"]
    assert sorted(reply_schema["$defs"]["UiOption"]["properties"]) == ["label", "value"]
    assert "title" in reply_schema["$defs"]["UiItem"]["properties"]

    # the guarded tools must advertise confirm_token as required
    for guarded in names.GUARDED_TOOLS:
        assert "confirm_token" in _required(decls[guarded]), guarded

    skills = {s.frontmatter.name for s in load_skills_from_dir(SKILLS_DIR)}
    assert skills == {names.SKILL_TRAIN_SEARCH, names.SKILL_BOOKING,
                      names.SKILL_CANCEL_REFUND, names.SKILL_REPLY_FORMAT}, skills
    print(f"agent.py ok — {len(decls)} tools, {len(skills)} skills, model {MODEL}")


if __name__ == "__main__":
    import asyncio

    asyncio.run(selfcheck())
