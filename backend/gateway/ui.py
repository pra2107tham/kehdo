"""The ui_reply tool — the only path from the agent to the user's screen.

Live models have no structured output (docs/02-agent-architecture.md §8), so the
screen is built from this tool's *arguments*. The gateway validates them with
Pydantic; an invalid call comes back as a tool error the model can read and fix.
"""

import json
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


class UiJourney(BaseModel):
    """The booking as fields, so the review reads as a card and not a paragraph.

    Every value here was quoted by a tool; the model copies them across, it
    does not compute them. Strings, not codes, because the screen shows them
    as they are — except `fare`, which the app formats and totals.
    """

    train: str  # "12951 · मुंबई राजधानी"
    from_station: str  # "बांद्रा टर्मिनस (BDTS)"
    to_station: str  # "नई दिल्ली (NDLS)"
    date: str  # "21 नवंबर 2026"
    travel_class: str  # "एसी 3 टियर (3A)"
    passengers: list[str]  # ["प्रथम · 22 वर्ष · पुरुष"]
    fare: int  # whole rupees, the total for everyone


class UiReply(BaseModel):
    type: Literal["text", "single_choice", "multi_choice", "list"]
    text: str
    options: list[UiOption] = []
    items: list[UiItem] = []
    journey: Optional[UiJourney] = None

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
    journey: Optional[UiJourney] = None,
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
      journey: The review, as fields, on the one turn that asks the user to
        confirm and pay: {train, from_station, to_station, date, travel_class,
        passengers, fare}. The app lays these out as a card, so `text` stays
        one short sentence instead of carrying the whole booking as prose.
        Every string is printed on screen exactly as you write it, so write
        them in the user's language, the way you said them out loud: the
        station as its full name with the code ("छत्रपति शिवाजी महाराज
        टर्मिनस (CSMT)"), the date as a person reads it ("21 नवंबर 2026"),
        never an ISO date or a bare code. `fare` alone is a number — whole
        rupees, no symbol, the app formats it.

    Returns:
      {"status": "ok", "reply": {...}} once the screen is on its way, or
      {"status": "error", "error": "..."} when the arguments do not fit the
      type — fix the field it names and call ui_reply again.
    """
    try:
        reply = UiReply(
            type=type, text=text, options=options or [], items=items or [],
            journey=journey,
        )
    except ValidationError as e:
        return {"status": "error", "error": _plain(e)}
    return {"status": "ok", "reply": reply.model_dump(exclude_none=True)}


def pnr_of(payload: Any) -> str:
    """The PNR inside a create_booking response, whatever MCP wrapped it in.

    The model says the PNR out loud and then skips ui_reply, so paying by voice
    ended on a conversation that showed nothing. The booking response is the
    one dependable sign the ticket exists — and it arrives as a dict, as a list
    of content blocks, or as a JSON string, depending on the tool's route.
    """
    return _dig(payload, "pnr", str) or ""


def passengers_of(payload: Any) -> list[dict]:
    """The saved passengers inside a list_passengers response, same wrapping."""
    return _dig(payload, "passengers", list) or []


def _dig(payload: Any, key: str, kind: type) -> Any:
    """First `key` of type `kind` anywhere in a dict / list / JSON string."""
    if isinstance(payload, dict):
        if isinstance(v := payload.get(key), kind):
            return v
        return next((r for v in payload.values() if (r := _dig(v, key, kind))), None)
    if isinstance(payload, list):
        return next((r for v in payload if (r := _dig(v, key, kind))), None)
    if isinstance(payload, str) and f'"{key}"' in payload:
        try:
            return _dig(json.loads(payload), key, kind)
        except json.JSONDecodeError:
            return None
    return None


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
    rev = ui_reply(
        "single_choice",
        "पुष्टि करें?",
        options=[{"label": "हाँ", "value": "CONFIRM"}, {"label": "नहीं", "value": "CANCEL"}],
        journey={
            "train": "12951 · मुंबई राजधानी", "from_station": "बांद्रा टर्मिनस (BDTS)",
            "to_station": "नई दिल्ली (NDLS)", "date": "21 नवंबर 2026",
            "travel_class": "एसी 3 टियर (3A)", "passengers": ["प्रथम · 22 वर्ष · पुरुष"],
            "fare": 3155,
        },
    )
    assert rev["status"] == "ok" and rev["reply"]["journey"]["fare"] == 3155, rev
    assert "journey" not in ui_reply("text", "नमस्ते")["reply"]  # absent, not null
    print("ui.py ok")


    assert pnr_of({"pnr": "8503814213"}) == "8503814213"
    assert pnr_of({"result": {"content": [{"text": '{"pnr": "8412330071"}'}]}}) == "8412330071"
    assert pnr_of({"error": "confirm_token missing or already used."}) == ""

if __name__ == "__main__":
    selfcheck()
