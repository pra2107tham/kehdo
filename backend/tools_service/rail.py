"""Stations, trains, availability and fares."""

from __future__ import annotations

from typing import Any, Optional

from . import stations
from .data import (
    _CITY_ALIASES,
    _CITY_LOCAL,
    _DURATIONS,
    _route,
    _legs,
    _STATIONS,
    _TRAINS,
    _station,
    _train,
)

def find_stations(query: str) -> dict[str, Any]:
    """Find the stations a place name could mean, in any language.

    Handles Devanagari and Latin alike, along with the spellings people
    actually use: Tirupathi, Varanasee, Bambai, नई दिल्ली. Matching is
    transliteration + a phonetic key + fuzzy search over every station in
    India (tools_service/stations.py).

    Args:
      query: The place as the user said it — "Mumbai", "मुंबई", "Dadar",
        "Tirupati", or a station code.

    Returns:
      {"candidates": [{code, name, local, city, city_local}], "city",
      "city_local"}. `local` is the station's name in the user's script when we
      have one — use it for anything they read, and fall back to `name` when it
      is null. Several candidates in one city means the user travels from a
      cluster: ask which station, or offer all of them.
    """
    return stations.lookup(query)


def _hm(minutes: int) -> str:
    return f"{minutes // 60:02d}h {minutes % 60:02d}m"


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
    a, b = from_code.upper(), to_code.upper()
    out = []
    for t in _TRAINS:
        # Match any pair along the route, in travel order, so a train is found
        # between two of its intermediate stops and not only to its terminus.
        route = _route(t)
        codes = [code for code, _ in route]
        if a not in codes or b not in codes or codes.index(a) >= codes.index(b):
            continue
        i, j = codes.index(a), codes.index(b)
        out.append({
            "train_no": t["no"], "name": t["name"],
            "from_code": a, "to_code": b,
            "dep": route[i][1], "arr": route[j][1],
            "duration": _hm(sum(_legs(t)[i:j])),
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


def selfcheck() -> None:
    """The route model, which is easy to get subtly wrong past midnight."""
    from .data import _DURATIONS, _TRAINS

    assert search_trains("NDLS", "BDTS", "2026-11-22")["trains"], "no return service"
    assert search_trains("BDTS", "NDLS", "2026-11-22")["trains"], "no outbound"
    assert not search_trains("NDLS", "NDLS", "2026-11-22")["trains"], "A to A"
    assert not search_trains("BDTS", "ST", "2026-11-22")["trains"] == [], "same-route pair"

    # a leg of a journey can never be longer than the journey
    for t in _TRAINS:
        whole = _hm(sum(_legs(t)))
        assert whole == _DURATIONS[t["no"]], f'{t["no"]} {whole} != {_DURATIONS[t["no"]]}'

    # Tirupati arrives 00:55 on a 25-hour run: read off the clock that leg
    # looks like 47 minutes, which is the bug this guards.
    dr = next(x for x in search_trains("DR", "TPTY", "2026-11-22")["trains"]
              if x["train_no"] == "11042")
    assert dr["duration"] == "24h 47m", dr["duration"]
    print("rail selfcheck ok")


if __name__ == "__main__":
    selfcheck()
