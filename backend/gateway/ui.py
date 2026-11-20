"""The ui_reply tool — the only path from the agent to the user's screen.

Live models have no structured output (docs/02-agent-architecture.md §8), so the
screen is built from this tool's *arguments*. The gateway validates them with
Pydantic; an invalid call comes back as a tool error the model can read and fix.
"""

from typing import Any, Literal, Optional

from pydantic import BaseModel, ValidationError, model_validator


class UiOption(BaseModel):
    """One tappable answer. label = user's language, value = code the app returns."""

    label: str
    value: str


class UiItem(BaseModel):
    """One card in a `list` reply. Maps to the train card in docs/04-screen-specs.md S3."""

    value: str  # what the app sends back on tap, e.g. the train number
    title: str  # "11021 · Chalukya Express"
    subtitle: Optional[str] = None  # "Dadar 15:35 -> Tirupati 21:40 · 30h 05m"
    badge: Optional[str] = None  # cheapest fare
    note: Optional[str] = None  # availability, in the tool's own words


class UiReply(BaseModel):
    type: Literal["text", "single_choice", "multi_choice", "list"]
    text: str
    options: list[UiOption] = []
    items: list[UiItem] = []

    @model_validator(mode="after")
    def _shape_matches_type(self):
        if self.type in ("single_choice", "multi_choice"):
            if len(self.options) < 2:
                raise ValueError(
                    f"{self.type} needs at least 2 options; one option is not a choice,"
                    " use type='text' instead"
                )
            if self.items:
                raise ValueError(f"{self.type} takes options, not items")
        elif self.type == "list":
            if not self.items:
                raise ValueError("list needs at least 1 item")
            if self.options:
                raise ValueError("list takes items, not options")
        else:  # text
            if self.options or self.items:
                raise ValueError("text takes neither options nor items")
        return self


def ui_reply(
    type: str,
    text: str,
    options: Optional[list[UiOption]] = None,
    items: Optional[list[UiItem]] = None,
) -> dict[str, Any]:
    """Show the user a screen. Call this exactly once at the end of every turn.

    Args:
      type: One of "text" (a statement or an answer), "single_choice" (one
        question, 2-6 answers), "multi_choice" (they may pick several), "list"
        (records to compare and pick from, e.g. trains).
      text: The one short sentence the user reads on screen, in their language.
      options: For single_choice/multi_choice. Each {label, value}: label in the
        user's language (place names in English), value a code such as "DR",
        "ALL_MUMBAI", "3A".
      items: For list. Each {value, title, subtitle, badge, note}; only value
        and title are required.

    Returns:
      {"status": "ok", "reply": {...}} once the screen is on its way, or
      {"status": "error", "error": "..."} when the arguments do not fit the
      type — fix the field it names and call ui_reply again.
    """
    try:
        reply = UiReply(
            type=type, text=text, options=options or [], items=items or []
        )
    except ValidationError as e:
        return {"status": "error", "error": _plain(e)}
    return {"status": "ok", "reply": reply.model_dump(exclude_none=True)}


def _plain(e: ValidationError) -> str:
    """Pydantic errors as one line the model can act on."""
    return "; ".join(
        f"{'.'.join(str(p) for p in err['loc']) or 'reply'}: {err['msg']}"
        for err in e.errors()
    )


def selfcheck() -> None:
    assert ui_reply("text", "नमस्ते")["status"] == "ok"
    assert ui_reply("text", "hi", options=[{"label": "a", "value": "A"}])["status"] == "error"
    assert ui_reply("single_choice", "कहाँ से?", options=[{"label": "a", "value": "A"}])["status"] == "error"
    ok = ui_reply(
        "single_choice",
        "मुंबई में कौन-से स्टेशन से?",
        options=[
            {"label": "Dadar", "value": "DR"},
            {"label": "सब Mumbai स्टेशन", "value": "ALL_MUMBAI"},
        ],
    )
    assert ok["status"] == "ok" and len(ok["reply"]["options"]) == 2, ok
    assert ui_reply("list", "trains", items=[])["status"] == "error"
    lst = ui_reply("list", "4 ट्रेनें", items=[{"value": "11021", "title": "11021 · Chalukya"}])
    assert lst["reply"]["items"][0]["value"] == "11021"
    assert "subtitle" not in lst["reply"]["items"][0]  # exclude_none keeps replies small
    assert ui_reply("radio", "x")["status"] == "error"
    print("ui.py ok")


if __name__ == "__main__":
    selfcheck()
