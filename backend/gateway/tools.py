"""STUB data tools — same names and signatures as the real MCP tools.

Every function here is a placeholder with hardcoded Mumbai -> Tirupati data, so
the agent loop can be built and judged before the `tools` service exists. The
real ones live behind `/mcp` (docs/01-architecture.md §6) and arrive via
McpToolset; when they do, this module goes away and `agent.py` swaps the
toolset. Keep the arguments and the shape of the returns identical to that
table, or the swap turns into a rewrite.

Everything here speaks English: tool arguments and tool results are English
text and codes (AGENTS.md §3.4). The agent translates for the user.
"""

from __future__ import annotations

import secrets
from typing import Any, Optional

from . import names

# --- stations (AGENTS.md §7: Mumbai cluster + Tirupati) ----------------------

_STATIONS = [
    # `local` is the Devanagari name the user reads. In the real tools service it
    # comes from STATION_ALIAS where lang='hi' (docs/01-architecture.md §9), so
    # the agent never has to transliterate a station name itself and cannot
    # invent a spelling.
    {"code": "CSMT", "name": "Chhatrapati Shivaji Maharaj Terminus",
     "local": "छत्रपति शिवाजी महाराज टर्मिनस", "city": "Mumbai",
     "aliases": ["csmt", "vt", "bombay vt", "छत्रपति शिवाजी टर्मिनस", "सीएसएमटी"]},
    {"code": "DR", "name": "Dadar Central", "local": "दादर", "city": "Mumbai",
     "aliases": ["dadar", "दादर"]},
    {"code": "LTT", "name": "Lokmanya Tilak Terminus",
     "local": "लोकमान्य तिलक टर्मिनस", "city": "Mumbai",
     "aliases": ["ltt", "kurla terminus", "लोकमान्य तिलक टर्मिनस", "एलटीटी"]},
    {"code": "BDTS", "name": "Bandra Terminus", "local": "बांद्रा टर्मिनस",
     "city": "Mumbai", "aliases": ["bandra", "बांद्रा"]},
    {"code": "TNA", "name": "Thane", "local": "ठाणे", "city": "Mumbai",
     "aliases": ["thane", "ठाणे"]},
    {"code": "KYN", "name": "Kalyan Junction", "local": "कल्याण जंक्शन",
     "city": "Mumbai", "aliases": ["kalyan", "कल्याण"]},
    {"code": "TPTY", "name": "Tirupati", "local": "तिरुपति", "city": "Tirupati",
     "aliases": ["tirupati", "balaji", "तिरुपति", "तिरुपती"]},
    {"code": "PUNE", "name": "Pune Junction", "local": "पुणे जंक्शन", "city": "Pune",
     "aliases": ["pune", "poona", "पुणे", "पूणे"]},
    {"code": "NK", "name": "Nashik Road", "local": "नाशिक रोड", "city": "Nashik",
     "aliases": ["nashik", "nasik", "नाशिक", "नासिक"]},
    {"code": "NGP", "name": "Nagpur Junction", "local": "नागपूर जंक्शन", "city": "Nagpur",
     "aliases": ["nagpur", "नागपूर", "नागपुर"]},
    {"code": "NDLS", "name": "New Delhi", "local": "नई दिल्ली", "city": "Delhi",
     "aliases": ["new delhi", "नई दिल्ली", "एनडीएलएस"]},
    {"code": "DLI", "name": "Old Delhi", "local": "पुरानी दिल्ली", "city": "Delhi",
     "aliases": ["old delhi", "purani dilli", "पुरानी दिल्ली"]},
    {"code": "NZM", "name": "Hazrat Nizamuddin", "local": "हज़रत निज़ामुद्दीन",
     "city": "Delhi", "aliases": ["nizamuddin", "निजामुद्दीन", "निज़ामुद्दीन"]},
    {"code": "ADI", "name": "Ahmedabad Junction", "local": "अहमदाबाद जंक्शन",
     "city": "Ahmedabad", "aliases": ["ahmedabad", "amdavad", "अहमदाबाद"]},
    {"code": "ST", "name": "Surat", "local": "सूरत", "city": "Surat",
     "aliases": ["surat", "सूरत"]},
    {"code": "JP", "name": "Jaipur Junction", "local": "जयपुर जंक्शन", "city": "Jaipur",
     "aliases": ["jaipur", "जयपुर", "जैपुर"]},
    {"code": "BSB", "name": "Varanasi Junction", "local": "वाराणसी जंक्शन",
     "city": "Varanasi", "aliases": ["varanasi", "banaras", "kashi", "वाराणसी", "बनारस", "काशी"]},
    {"code": "LKO", "name": "Lucknow Charbagh", "local": "लखनऊ चारबाग",
     "city": "Lucknow", "aliases": ["lucknow", "लखनऊ"]},
    {"code": "PNBE", "name": "Patna Junction", "local": "पटना जंक्शन", "city": "Patna",
     "aliases": ["patna", "पटना"]},
    {"code": "BPL", "name": "Bhopal Junction", "local": "भोपाल जंक्शन", "city": "Bhopal",
     "aliases": ["bhopal", "भोपाल"]},
    {"code": "SBC", "name": "KSR Bengaluru", "local": "बेंगलुरु", "city": "Bengaluru",
     "aliases": ["bangalore", "bengaluru", "बेंगलुरु", "बंगलोर"]},
    {"code": "YPR", "name": "Yesvantpur Junction", "local": "यशवंतपुर जंक्शन",
     "city": "Bengaluru", "aliases": ["yesvantpur", "यशवंतपुर"]},
    {"code": "SC", "name": "Secunderabad Junction", "local": "सिकंदराबाद जंक्शन",
     "city": "Hyderabad", "aliases": ["secunderabad", "hyderabad", "सिकंदराबाद", "हैदराबाद"]},
    {"code": "MAS", "name": "MGR Chennai Central", "local": "चेन्नई सेंट्रल",
     "city": "Chennai", "aliases": ["chennai", "madras", "चेन्नई", "मद्रास"]},
]

# The city name the user reads, for "all stations in <city>" options.
_CITY_LOCAL = {
    "Mumbai": "मुंबई", "Tirupati": "तिरुपति", "Delhi": "दिल्ली", "Pune": "पुणे",
    "Nashik": "नाशिक", "Nagpur": "नागपूर", "Bengaluru": "बेंगलुरु",
    "Hyderabad": "हैदराबाद", "Chennai": "चेन्नई", "Ahmedabad": "अहमदाबाद",
    "Surat": "सूरत", "Jaipur": "जयपुर", "Varanasi": "वाराणसी",
    "Lucknow": "लखनऊ", "Patna": "पटना", "Bhopal": "भोपाल",
}

_CITY_ALIASES = {
    "Mumbai": ["mumbai", "bombay", "bambai", "मुंबई", "मुम्बई", "बम्बई"],
    "Tirupati": ["tirupati", "तिरुपति", "तिरुपती"],
    "Delhi": ["delhi", "dilli", "दिल्ली", "देहली"],
    "Pune": ["pune", "poona", "पुणे", "पूणे"],
    "Nashik": ["nashik", "nasik", "नाशिक", "नासिक"],
    "Nagpur": ["nagpur", "नागपूर", "नागपुर"],
    "Bengaluru": ["bangalore", "bengaluru", "बेंगलुरु", "बंगलोर"],
    "Hyderabad": ["hyderabad", "हैदराबाद"],
    "Chennai": ["chennai", "madras", "चेन्नई", "मद्रास"],
    "Ahmedabad": ["ahmedabad", "amdavad", "अहमदाबाद"],
    "Varanasi": ["varanasi", "banaras", "kashi", "वाराणसी", "बनारस", "काशी"],
}

# --- trains ------------------------------------------------------------------
# `stops` is (station_code, departure) in order, so a train that starts at CSMT
# and calls at Dadar is returned by a search from either — the duplicate the
# agent has to merge when the user picks all Mumbai stations (AGENTS.md §7).
#
# NOT VERIFIED: numbers, names and timings are plausible placeholders, the same
# ones as mobile/src/data/trains.ts. The datameet/railways import replaces them.

_TRAINS = [
    {"no": "11021", "dest": "TPTY", "name": "Chalukya Express", "arr": "15:10",
     "stops": [("DR", "15:35"), ("TNA", "16:05"), ("KYN", "16:40")],
     "classes": [
         {"code": "3A", "label": "AC 3 Tier", "fare": 2210, "availability": "seats available"},
         {"code": "2A", "label": "AC 2 Tier", "fare": 3180, "availability": "RAC"},
     ]},
    {"no": "17221", "dest": "TPTY", "name": "LTT Tirupati Express", "arr": "08:20",
     "stops": [("LTT", "06:45"), ("KYN", "07:30")],
     "classes": [
         {"code": "SL", "label": "Sleeper", "fare": 785, "availability": "seats available"},
         {"code": "3A", "label": "AC 3 Tier", "fare": 2040, "availability": "RAC"},
     ]},
    {"no": "12163", "dest": "TPTY", "name": "Dadar Tirupati Superfast", "arr": "18:45",
     "stops": [("DR", "20:10"), ("TNA", "20:38")],
     "classes": [
         {"code": "3A", "label": "AC 3 Tier", "fare": 2395, "availability": "seats available"},
         {"code": "2A", "label": "AC 2 Tier", "fare": 3420, "availability": "waiting list 12"},
     ]},
    {"no": "11042", "dest": "TPTY", "name": "CSMT Tirupati Express", "arr": "00:55",
     "stops": [("CSMT", "23:50"), ("DR", "00:08"), ("KYN", "00:52")],
     "classes": [
         {"code": "SL", "label": "Sleeper", "fare": 740, "availability": "RAC"},
         {"code": "3A", "label": "AC 3 Tier", "fare": 1950, "availability": "waiting list 31"},
     ]},
    {"no": "12951", "dest": "NDLS", "name": "Mumbai Rajdhani", "arr": "08:35",
     "stops": [("BDTS", "17:00"), ("ST", "19:43")],
     "classes": [
         {"code": "3A", "label": "AC 3 Tier", "fare": 3155, "availability": "seats available"},
         {"code": "2A", "label": "AC 2 Tier", "fare": 4480, "availability": "RAC"},
         {"code": "1A", "label": "AC First", "fare": 7585, "availability": "seats available"},
     ]},
    {"no": "12137", "dest": "NDLS", "name": "Punjab Mail", "arr": "11:10",
     "stops": [("CSMT", "19:35"), ("DR", "19:52"), ("NK", "23:05")],
     "classes": [
         {"code": "SL", "label": "Sleeper", "fare": 755, "availability": "seats available"},
         {"code": "3A", "label": "AC 3 Tier", "fare": 1985, "availability": "waiting list 8"},
     ]},
    {"no": "11007", "dest": "PUNE", "name": "Deccan Express", "arr": "11:00",
     "stops": [("CSMT", "07:00"), ("DR", "07:14"), ("TNA", "07:42")],
     "classes": [
         {"code": "2S", "label": "Second Sitting", "fare": 125, "availability": "seats available"},
         {"code": "CC", "label": "Chair Car", "fare": 455, "availability": "seats available"},
     ]},
    {"no": "12124", "dest": "PUNE", "name": "Deccan Queen", "arr": "20:25",
     "stops": [("CSMT", "17:10"), ("DR", "17:26")],
     "classes": [
         {"code": "CC", "label": "Chair Car", "fare": 520, "availability": "RAC"},
         {"code": "2S", "label": "Second Sitting", "fare": 150, "availability": "seats available"},
     ]},
    {"no": "12290", "dest": "NGP", "name": "Nagpur Duronto", "arr": "06:05",
     "stops": [("CSMT", "20:15")],
     "classes": [
         {"code": "3A", "label": "AC 3 Tier", "fare": 1845, "availability": "seats available"},
         {"code": "2A", "label": "AC 2 Tier", "fare": 2650, "availability": "waiting list 4"},
     ]},
    {"no": "12618", "dest": "NZM", "name": "Mangala Lakshadweep Express", "arr": "05:30",
     "stops": [("PUNE", "09:15"), ("NK", "13:40"), ("BPL", "22:10")],
     "classes": [
         {"code": "SL", "label": "Sleeper", "fare": 690, "availability": "seats available"},
         {"code": "3A", "label": "AC 3 Tier", "fare": 1820, "availability": "RAC"},
     ]},
    {"no": "12559", "dest": "BSB", "name": "Shiv Ganga Express", "arr": "08:40",
     "stops": [("NDLS", "18:55")],
     "classes": [
         {"code": "SL", "label": "Sleeper", "fare": 430, "availability": "seats available"},
         {"code": "3A", "label": "AC 3 Tier", "fare": 1155, "availability": "seats available"},
         {"code": "2A", "label": "AC 2 Tier", "fare": 1640, "availability": "waiting list 15"},
     ]},
    {"no": "12802", "dest": "BSB", "name": "Purushottam Express", "arr": "14:20",
     "stops": [("NDLS", "22:10"), ("LKO", "04:35")],
     "classes": [
         {"code": "SL", "label": "Sleeper", "fare": 415, "availability": "RAC"},
         {"code": "3A", "label": "AC 3 Tier", "fare": 1110, "availability": "waiting list 22"},
     ]},
    {"no": "12627", "dest": "SBC", "name": "Karnataka Express", "arr": "19:30",
     "stops": [("NDLS", "20:15"), ("BPL", "06:50")],
     "classes": [
         {"code": "SL", "label": "Sleeper", "fare": 815, "availability": "seats available"},
         {"code": "3A", "label": "AC 3 Tier", "fare": 2165, "availability": "RAC"},
     ]},
    {"no": "12701", "dest": "SC", "name": "Hussainsagar Express", "arr": "08:05",
     "stops": [("CSMT", "21:40"), ("PUNE", "01:15")],
     "classes": [
         {"code": "SL", "label": "Sleeper", "fare": 530, "availability": "seats available"},
         {"code": "3A", "label": "AC 3 Tier", "fare": 1420, "availability": "seats available"},
     ]},
    {"no": "12009", "dest": "ADI", "name": "Shatabdi Express", "arr": "13:40",
     "stops": [("BDTS", "06:25"), ("ST", "09:08")],
     "classes": [
         {"code": "CC", "label": "Chair Car", "fare": 1285, "availability": "seats available"},
         {"code": "EC", "label": "Executive Chair Car", "fare": 2420, "availability": "RAC"},
     ]},
    {"no": "12955", "dest": "JP", "name": "Jaipur Superfast", "arr": "06:10",
     "stops": [("BDTS", "18:50"), ("ST", "21:35")],
     "classes": [
         {"code": "SL", "label": "Sleeper", "fare": 615, "availability": "waiting list 9"},
         {"code": "3A", "label": "AC 3 Tier", "fare": 1655, "availability": "seats available"},
     ]},
]

_DURATIONS = {
    "11021": "23h 35m", "17221": "25h 35m", "12163": "22h 35m", "11042": "25h 05m",
    "12951": "15h 35m", "12137": "15h 35m", "11007": "04h 00m", "12124": "03h 15m",
    "12290": "09h 50m", "12618": "20h 15m", "12559": "13h 45m", "12802": "16h 10m",
    "12627": "23h 15m", "12701": "10h 25m", "12009": "07h 15m", "12955": "11h 20m",
}


def _station(code: str) -> Optional[dict[str, Any]]:
    return next((s for s in _STATIONS if s["code"] == code.upper()), None)


# Bookings made in this process. The real service keeps these in Postgres;
# what matters here is that a ticket the user just bought is the ticket they
# see, instead of a fixture that contradicts them.
_TICKETS: dict[str, dict[str, Any]] = {
    "8412330071": {
        "pnr": "8412330071", "train_no": "11021", "name": "Chalukya Express",
        "date": "2026-11-21", "from_code": "DR", "to_code": "TPTY",
        "travel_class": "3A", "status": "CONFIRMED", "coach": "B2",
        "berths": ["21, lower"], "total_fare": 2245,
        "passengers": [{"name": "Shakuntala Devi", "age": 62, "gender": "F"}],
    }
}

# IRCTC cancellation charges per passenger, by class, more than 48h before
# departure. Under 48h the percentage slabs apply; the knowledge base explains
# them and this table is what the booking tool actually charges.
_CANCEL_FLAT = {"1A": 240, "2A": 200, "3A": 180, "SL": 120, "2S": 60, "CC": 180}


def _cancel_charge(travel_class: str, paid: int) -> int:
    flat = _CANCEL_FLAT.get(travel_class, 120)
    return min(flat, paid)


def _train(train_no: str) -> dict[str, Any] | None:
    return next((t for t in _TRAINS if t["no"] == train_no), None)


# --- rail --------------------------------------------------------------------

def find_stations(query: str) -> dict[str, Any]:
    """Find the stations a place name could mean, in any language.

    Args:
      query: The place as the user said it — "Mumbai", "मुंबई", "Dadar", "Tirupati".

    Returns:
      {"candidates": [{code, name, local, city, city_local}], "city": str | None}.
      `local` is the station's name in the user's script — use it for anything
      they read. Several candidates in one city means the user travels from a
      cluster: ask which station, or offer all of them.
    """
    q = query.strip().lower()
    city = next(
        (c for c, al in _CITY_ALIASES.items() if q in al or c.lower() == q), None
    )
    if city:
        hits = [s for s in _STATIONS if s["city"] == city]
    else:
        hits = [
            s for s in _STATIONS
            if q in s["name"].lower() or q == s["code"].lower()
            or any(q in a or a in q for a in s["aliases"])
        ]
    return {
        "candidates": [
            {
                "code": s["code"],
                "name": s["name"],
                "local": s["local"],
                "city": s["city"],
                "city_local": _CITY_LOCAL.get(s["city"], s["city"]),
            }
            for s in hits
        ],
        "city": city,
        "city_local": _CITY_LOCAL.get(city) if city else None,
    }


def search_trains(from_code: str, to_code: str, date: str) -> dict[str, Any]:
    """Trains leaving one station for another on one date.

    Call it once per origin station, in the same step, when the user travels
    from a city with several stations.

    Args:
      from_code: Origin station code, e.g. "DR".
      to_code: Destination station code, e.g. "TPTY".
      date: Journey date as YYYY-MM-DD.

    Returns:
      {"trains": [{train_no, name, from_code, to_code, dep, arr, duration,
      classes:[{code, label, fare, availability}]}]}. The same train can come
      back from several origins in one city — merge on train_no.
    """
    out = []
    for t in _TRAINS:
        dep = next((d for code, d in t["stops"] if code == from_code.upper()), None)
        if dep is None or t["dest"] != to_code.upper():
            continue
        out.append({
            "train_no": t["no"], "name": t["name"],
            "from_code": from_code.upper(), "to_code": to_code.upper(),
            "dep": dep, "arr": t["arr"], "duration": _DURATIONS[t["no"]],
            "date": date, "classes": t["classes"],
        })
    return {"trains": sorted(out, key=lambda r: r["dep"])}


def check_availability(train_no: str, date: str, travel_class: str) -> dict[str, Any]:
    """Seat availability for one class on one train.

    Args:
      train_no: e.g. "11021".
      date: YYYY-MM-DD.
      travel_class: Class code, e.g. "3A", "SL", "2A".

    Returns:
      {"availability": str} in plain words — "seats available", "RAC",
      "waiting list 12". Tell the user these words. Never turn them into a
      percentage or a chance of confirmation.
    """
    cls = _find_class(train_no, travel_class)
    if not cls:
        return {"error": f"train {train_no} has no class {travel_class}"}
    return {"train_no": train_no, "date": date, "travel_class": cls["code"],
            "availability": cls["availability"]}


def get_fare(train_no: str, travel_class: str) -> dict[str, Any]:
    """Fare per passenger for one class, in rupees.

    Args:
      train_no: e.g. "11021".
      travel_class: Class code, e.g. "3A".

    Returns:
      {"fare": int, "currency": "INR"} — per passenger, taxes included.
    """
    cls = _find_class(train_no, travel_class)
    if not cls:
        return {"error": f"train {train_no} has no class {travel_class}"}
    return {"train_no": train_no, "travel_class": cls["code"],
            "fare": cls["fare"], "currency": "INR"}


def _find_class(train_no: str, travel_class: str) -> Optional[dict[str, Any]]:
    train = next((t for t in _TRAINS if t["no"] == train_no), None)
    if not train:
        return None
    return next(
        (c for c in train["classes"] if c["code"].upper() == travel_class.upper()), None
    )


# --- the money guard (AGENTS.md §3.5, §4) ------------------------------------
# A token exists only because the app told the gateway a real user tapped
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
        "pnr": "8" + secrets.token_hex(4)[:9].upper(),
        "status": "CONFIRMED",
        "train_no": train_no,
        "name": train["name"] if train else train_no,
        "date": date, "travel_class": cls["code"],
        "from_code": train["stops"][0][0] if train else "",
        "to_code": train["stops"][-1][0] if train else "",
        "coach": "B2", "berths": [f"{20 + i}, lower" for i in range(len(passengers))],
        "passengers": passengers,
        "total_fare": cls["fare"] * len(passengers), "currency": "INR",
        "payment": "MOCK — no real money moved",
    }
    # Remember it: a ticket the user just bought has to show up in their list.
    _TICKETS[booking["pnr"]] = booking
    return booking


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
        {k: t[k] for k in
         ("pnr", "train_no", "name", "date", "from_code", "to_code",
          "travel_class", "status")}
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
            "train_no": t["train_no"], "name": t["name"], "date": t["date"],
            "travel_class": t["travel_class"]}


# --- knowledge ---------------------------------------------------------------

# The rule texts ask_knowledge answers from. In the real tools service these
# are PDFs in a Gemini File Search store (docs/01-architecture.md §11); the
# shape of the answer is the same, so the agent does not change when they move.
_KNOWLEDGE = [
    {
        "keys": ["tatkal", "last minute", "emergency booking"],
        "answer": (
            "Tatkal booking opens one day before the journey date, not counting "
            "the day of travel. For AC classes (2A, 3A, CC, EC) the window opens "
            "at 10:00 AM; for Sleeper and second seating it opens at 11:00 AM. "
            "Tatkal costs extra: 30% of the base fare for AC classes and 10% for "
            "Sleeper, within fixed minimums and maximums. A confirmed Tatkal "
            "ticket gets no refund if you cancel it, except when the train is "
            "cancelled or runs more than three hours late. One PNR can hold at "
            "most four passengers under Tatkal, and an ID proof is compulsory."
        ),
        "sources": ["IRCTC Tatkal Scheme rules"],
    },
    {
        "keys": ["cancel", "refund", "cancellation charge", "money back"],
        "answer": (
            "For a confirmed ticket cancelled more than 48 hours before "
            "departure, a flat charge applies per passenger: Rs 240 for AC First "
            "and Executive, Rs 200 for AC 2 Tier, Rs 180 for AC 3 Tier, Chair Car "
            "and AC 3 Economy, Rs 120 for Sleeper and Rs 60 for second class. "
            "Between 48 and 12 hours before departure the charge is 25% of the "
            "fare; between 12 and 4 hours it is 50%. Inside 4 hours of departure "
            "a confirmed ticket gets no refund at all. RAC and waiting-list "
            "tickets cancelled up to 30 minutes before departure refund the fare "
            "minus a small clerkage charge. Refunds reach the account that paid "
            "in three to five working days."
        ),
        "sources": ["Railway Passengers (Cancellation of Ticket and Refund of "
                    "Fare) Rules, 2015"],
    },
    {
        "keys": ["waiting list", "waitlist", "wl", "rac", "confirm chance"],
        "answer": (
            "RAC means Reservation Against Cancellation: you have a seat and may "
            "get a full berth if someone cancels, and you can always board the "
            "train. A waiting-list ticket does not allow you to board a reserved "
            "coach unless it gets confirmed before the chart is prepared, which "
            "happens about four hours before departure. A waiting-list ticket "
            "booked online that stays unconfirmed at charting is cancelled "
            "automatically and the money is refunded without you doing anything."
        ),
        "sources": ["Indian Railways reservation rules"],
    },
    {
        "keys": ["id proof", "identity", "aadhaar", "documents", "what to carry"],
        "answer": (
            "Every passenger on a reserved ticket must carry one original photo "
            "ID: Aadhaar, voter card, passport, PAN card, driving licence, a "
            "photo ID issued by a government office, or a student photo ID from a "
            "recognised school. A photocopy is not accepted, but the Aadhaar or "
            "driving licence shown from the DigiLocker or mAadhaar app is. At "
            "least one passenger on the PNR must carry the ID named on it."
        ),
        "sources": ["Indian Railways ticket checking rules"],
    },
    {
        "keys": ["child", "children", "kid", "age", "infant"],
        "answer": (
            "Children under five travel free in reserved classes but get no "
            "separate berth. From five up to eleven years you may either pay half "
            "fare without a berth, or the full fare to get a berth of their own. "
            "From twelve years the full adult fare applies."
        ),
        "sources": ["Indian Railways fare rules"],
    },
    {
        "keys": ["senior", "old age", "concession", "discount"],
        "answer": (
            "Senior citizen concession on train fares has been suspended since "
            "2020 and has not been restored, so passengers of every age pay the "
            "same fare. Lower berths are still allotted by preference to senior "
            "citizens and to women over 45 when they are available."
        ),
        "sources": ["Indian Railways circulars on concessions"],
    },
    {
        "keys": ["luggage", "baggage", "how much can i carry"],
        "answer": (
            "The free allowance per adult is 70 kg in AC First, 50 kg in AC 2 "
            "Tier, 40 kg in AC 3 Tier and Chair Car, 40 kg in Sleeper and 35 kg "
            "in second class. Anything beyond that should be booked in the "
            "luggage van and attracts a charge."
        ),
        "sources": ["Indian Railways luggage rules"],
    },
    {
        "keys": ["late", "delayed", "train running late", "compensation"],
        "answer": (
            "If the train is more than three hours late and you choose not to "
            "travel, you can claim a full refund by filing a TDR before the train "
            "departs from your boarding station. If the train is cancelled by the "
            "railways, the full fare is refunded automatically for tickets booked "
            "online."
        ),
        "sources": ["Railway Passengers (Cancellation of Ticket and Refund of "
                    "Fare) Rules, 2015"],
    },
]


def ask_knowledge(question_en: str) -> dict[str, Any]:
    """Look a railway rule up in the official rule documents.

    Rewrite the user's question in English before you call this, then explain the
    answer back in their language.

    Args:
      question_en: The question in English, e.g. "cancellation charge for AC 3
        Tier more than 48 hours before departure".

    Returns:
      {"answer_en", "sources": [str], "found": bool}. found=false means say you
      are not sure and point to IRCTC — do not fill the gap yourself.
    """
    q = question_en.lower()
    for topic in _KNOWLEDGE:
        if any(k in q for k in topic["keys"]):
            return {"found": True, "answer_en": topic["answer"],
                    "sources": topic["sources"]}
    return {
        "found": False,
        "answer_en": "",
        "sources": [],
        "note": "Not in the rule documents. Say you are not sure and point the "
                "user to irctc.co.in or 139.",
    }


RAIL = [find_stations, search_trains, check_availability, get_fare]
BOOKING = [create_booking, cancel_booking, list_tickets, ticket_status]
KNOWLEDGE = [ask_knowledge]
ALL = RAIL + BOOKING + KNOWLEDGE


def selfcheck() -> None:
    # names.py is the one place names live, so it must match the functions
    assert {f.__name__ for f in ALL} == {
        names.FIND_STATIONS, names.SEARCH_TRAINS, names.CHECK_AVAILABILITY,
        names.GET_FARE, names.CREATE_BOOKING, names.CANCEL_BOOKING,
        names.LIST_TICKETS, names.TICKET_STATUS, names.ASK_KNOWLEDGE,
    }

    # the cluster story: a city query returns every station, Tirupati just one
    assert len(find_stations("मुंबई")["candidates"]) == 6
    assert [c["code"] for c in find_stations("तिरुपति")["candidates"]] == ["TPTY"]
    assert [c["code"] for c in find_stations("Dadar")["candidates"]] == ["DR"]
    assert [c["code"] for c in find_stations("Pune")["candidates"]] == ["PUNE"]
    # Devanagari in, English station names out, with a local name to show
    assert find_stations("दिल्ली")["city"] == "Delhi"
    assert find_stations("बनारस")["candidates"][0]["local"] == "वाराणसी जंक्शन"
    assert find_stations("Narnia")["candidates"] == []

    # destination filtering is per train, not hardcoded to one route
    assert search_trains("CSMT", "PUNE", "2026-11-25")["trains"]
    assert not search_trains("CSMT", "BSB", "2026-11-25")["trains"]

    # a booking the user made is the booking they get back
    tok = issue_confirm_token()
    made = create_booking("11007", "2026-11-25", "CC",
                          [{"name": "A", "age": 30, "gender": "F"}], tok)
    assert made["pnr"] in [t["pnr"] for t in list_tickets("me")["tickets"]]
    assert ticket_status(made["pnr"])["train_no"] == "11007"

    # knowledge answers what it knows and refuses what it does not
    assert ask_knowledge("when does tatkal open")["found"]
    assert not ask_knowledge("who won the cricket match")["found"]

    # and the duplicate the agent must merge: 11042 leaves CSMT and calls at Dadar
    csmt = {t["train_no"] for t in search_trains("CSMT", "TPTY", "2026-11-21")["trains"]}
    dr = {t["train_no"] for t in search_trains("DR", "TPTY", "2026-11-21")["trains"]}
    assert "11042" in csmt & dr, (csmt, dr)
    assert [t["dep"] for t in search_trains("DR", "TPTY", "2026-11-21")["trains"]] == sorted(
        t["dep"] for t in search_trains("DR", "TPTY", "2026-11-21")["trains"]
    )

    # the money guard: no token, no booking — and a token works exactly once
    draft = dict(train_no="11021", date="2026-11-21", travel_class="3A",
                 passengers=[{"name": "Asha", "age": 62, "gender": "F"}])
    assert "error" in create_booking(**draft, confirm_token="")
    assert "error" in create_booking(**draft, confirm_token="ct_madeup")
    token = issue_confirm_token()
    booked = create_booking(**draft, confirm_token=token)
    assert booked["status"] == "CONFIRMED" and booked["total_fare"] == 2210, booked
    assert "error" in create_booking(**draft, confirm_token=token)  # single use
    assert "error" in cancel_booking("8412330071", "ct_madeup")
    # 3A flat charge is 180 (IRCTC, >48h), so 2245 paid refunds 2065.
    assert cancel_booking("8412330071", issue_confirm_token())["refund"] == 2065

    assert ask_knowledge("cancellation charge for 3A")["found"] is True
    assert ask_knowledge("who won the cricket")["found"] is False
    print("tools.py ok")


if __name__ == "__main__":
    selfcheck()
