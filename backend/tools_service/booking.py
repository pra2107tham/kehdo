"""Booking, cancelling, and the money guard that protects both."""

from __future__ import annotations

import secrets
from typing import Any, Optional

from .data import _CANCEL_FLAT, _TICKETS, _cancel_charge, _local_name, _train
from .rail import _find_class

# Confirm. The model cannot mint one: it never calls issue_confirm_token.
#
# ponytail: in-process, single-use, lost on restart. Moves to the bookings table
# with the draft when the booking service lands (slice 4).

_TOKENS: set[str] = set()


def issue_confirm_token() -> str:
    """Gateway-only: called when the APP reports a confirm tap. Not a model tool."""
    token = f"ct_{secrets.token_urlsafe(12)}"
    _TOKENS.add(token)
    return token


def _spend(token: Optional[str]) -> bool:
    if not token or token not in _TOKENS:
        return False
    _TOKENS.discard(token)  # single use: a changed draft needs a fresh confirm
    return True


_NO_TOKEN = {
    "error": "confirm_token missing or already used. Show the review and ask the"
             " user to tap Confirm; the app sends a fresh token after the tap."
}


# --- booking -----------------------------------------------------------------

def create_booking(
    train_no: str,
    date: str,
    travel_class: str,
    passengers: list[dict],
    confirm_token: str,
) -> dict[str, Any]:
    """Book the ticket and pay for it. Needs a confirm_token from the user's tap.

    Args:
      train_no: e.g. "11021".
      date: YYYY-MM-DD.
      travel_class: Class code, e.g. "3A".
      passengers: One {"name", "age", "gender"} per traveller; gender is
        "M", "F" or "O".
      confirm_token: The token the app sent after the user tapped Confirm on the
        review screen. You cannot create this value.

    Returns:
      {"pnr", "status", "coach", "berths", "total_fare"} on success, or
      {"error"} — read it and recover.
    """
    if not _spend(confirm_token):
        return _NO_TOKEN
    cls = _find_class(train_no, travel_class)
    if not cls:
        return {"error": f"train {train_no} has no class {travel_class}"}
    if not passengers:
        return {"error": "no passengers in the draft"}
    train = _train(train_no)
    booking = {
        # A real PNR is ten digits, and people read it off the ticket into a
        # form that accepts nothing else. Hex here looked fine until the PNR
        # screen rejected every booking this service made.
        "pnr": f"8{secrets.randbelow(10**9):09d}",
        "status": "CONFIRMED",
        "train_no": train_no,
        "name": train["name"] if train else train_no,
        "local": _local_name(train_no),
        "date": date, "travel_class": cls["code"],
        "from_code": train["stops"][0][0] if train else "",
        # the last entry of `stops` is an origin-side stop, not where the
        # train ends up: a Mumbai->Tirupati ticket read back as ending at KYN
        "to_code": train["dest"] if train else "",
        "coach": "B2", "berths": [f"{20 + i}, lower" for i in range(len(passengers))],
        "passengers": passengers,
        "total_fare": cls["fare"] * len(passengers), "currency": "INR",
        "payment": "MOCK — no real money moved",
    }
    # Remember it: a ticket the user just bought has to show up in their list.
    _TICKETS[booking["pnr"]] = booking
    return booking


def cancel_preview(pnr: str) -> dict[str, Any]:
    """What cancelling this ticket would cost and refund. Changes nothing.

    Call this before you tell the user any refund figure. The amounts are the
    booking system's, not the rule documents' — quoting a percentage from the
    rules is how you end up telling someone the wrong number.

    Args:
      pnr: The PNR the user wants to cancel.

    Returns:
      {"pnr", "paid", "charge", "refund", "currency", "refund_days"} or
      {"error"}.
    """
    t = _TICKETS.get(pnr)
    if not t:
        return {"error": f"no ticket with PNR {pnr} on this account"}
    if t["status"] == "CANCELLED":
        return {"error": f"PNR {pnr} is already cancelled"}
    paid = t["total_fare"]
    charge = _cancel_charge(t["travel_class"], paid)
    return {"pnr": pnr, "paid": paid, "charge": charge, "refund": paid - charge,
            "currency": "INR", "refund_days": "3-5",
            "note": "Nothing has been cancelled yet. The user must tap Confirm."}


def cancel_booking(pnr: str, confirm_token: str) -> dict[str, Any]:
    """Cancel a booked ticket and start the refund. Needs a confirm_token.

    Args:
      pnr: The PNR to cancel.
      confirm_token: The token the app sent after the user tapped Confirm.

    Returns:
      {"status", "refund", "refund_days"} — quote the refund from here, never
      your own arithmetic.
    """
    if not _spend(confirm_token):
        return _NO_TOKEN
    ticket = _TICKETS.get(pnr)
    if not ticket:
        return {"error": f"no ticket with PNR {pnr} on this account"}
    paid = ticket["total_fare"]
    charge = _cancel_charge(ticket["travel_class"], paid)
    ticket["status"] = "CANCELLED"
    return {"pnr": pnr, "status": "CANCELLED", "charge": charge,
            "refund": paid - charge, "currency": "INR", "refund_days": "3-5",
            "refund_to": "the UPI account that paid"}


def list_tickets(user_id: str) -> dict[str, Any]:
    """The user's tickets, upcoming first.

    Args:
      user_id: The signed-in user. Pass "me" for the current user.

    Returns:
      {"tickets": [{pnr, train_no, name, date, from_code, to_code, travel_class, status}]}
    """
    return {"tickets": [
        {**{k: t[k] for k in
            ("pnr", "train_no", "name", "date", "from_code", "to_code",
             "travel_class", "status")},
         "local": t.get("local") or _local_name(t["train_no"]),
         **_endpoint_names(t)}
        for t in sorted(_TICKETS.values(), key=lambda t: t["date"])
    ]}


def ticket_status(pnr: str) -> dict[str, Any]:
    """Current status of one ticket, with what was actually paid.

    Args:
      pnr: The PNR to look up.

    Returns:
      {"pnr", "status", "coach", "berths", "paid", "train_no", "date"}
    """
    t = _TICKETS.get(pnr)
    if not t:
        return {"error": f"no ticket with PNR {pnr} on this account"}
    return {"pnr": pnr, "status": t["status"], "coach": t["coach"],
            "berths": t["berths"], "paid": t["total_fare"], "currency": "INR",
            "from_code": t["from_code"], "to_code": t["to_code"],
            "passengers": t.get("passengers", []),
            "train_no": t["train_no"], "name": t["name"],
            "local": t.get("local") or _local_name(t["train_no"]), "date": t["date"],
            # A code is what the railway calls the station; a name is what the
            # passenger calls it. The screen needs both.
            **_endpoint_names(t),
            "travel_class": t["travel_class"]}


def _endpoint_names(t: dict[str, Any]) -> dict[str, Any]:
    """Devanagari names for the two ends of a journey, when we have them."""
    from . import stations

    out = {}
    for side in ("from", "to"):
        s = stations.by_code(t.get(f"{side}_code", "") or "")
        out[f"{side}_local"] = (s["local"] or s["name"]) if s else t.get(f"{side}_code", "")
    return out
