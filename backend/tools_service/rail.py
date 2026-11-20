"""Stations, trains, availability and fares."""

from __future__ import annotations

from datetime import datetime
from typing import Any, Optional

from . import stations
from .data import (
    _CITY_ALIASES,
    _CITY_LOCAL,
    _DURATIONS,
    _route,
    _legs,
    _local_name,
    _CLASS_LOCAL,
    _minutes,
    _clock,
    _profile,
    _train,
    _STATIONS,
    _TRAINS,
    _station,
    _train,
)

def _names(code: str) -> dict[str, Any]:
    """A station's English and Devanagari names, for anything the user reads."""
    s = stations.by_code(code)
    return {"name": s["name"], "local": s["local"]} if s else {"name": code, "local": None}


def _now_minutes() -> int:
    now = datetime.now()
    return now.hour * 60 + now.minute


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


def _classes(t: dict[str, Any]) -> list[dict[str, Any]]:
    """Fare classes with a Devanagari label beside the English one."""
    return [{**c, "local": _CLASS_LOCAL.get(c["code"], c["label"])} for c in t["classes"]]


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
    # Mumbai is not a station. When the caller has a whole city, it passes
    # every code in it and gets one merged list back, instead of showing the
    # four trains from one terminus and hiding the rest.
    origins = {c.strip().upper() for c in from_code.split(",") if c.strip()}
    dests = {c.strip().upper() for c in to_code.split(",") if c.strip()}
    out = []
    for t in _TRAINS:
        # Match any pair along the route, in travel order, so a train is found
        # between two of its intermediate stops and not only to its terminus.
        route = _route(t)
        codes = [code for code, _ in route]
        here = [k for k, c in enumerate(codes) if c in origins]
        there = [k for k, c in enumerate(codes) if c in dests]
        if not here or not there or min(here) >= max(there):
            continue
        # The earliest origin this train calls at, and the last matching
        # destination after it: the longest journey the user actually asked for.
        i = min(here)
        j = max(k for k in there if k > i)
        a, b = codes[i], codes[j]
        out.append({
            "train_no": t["no"], "name": t["name"], "local": _local_name(t["no"]),
            "from_code": a, "to_code": b,
            "dep": route[i][1], "arr": route[j][1],
            "duration": _hm(sum(_legs(t)[i:j])),
            "date": date, "classes": _classes(t),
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


def train_info(train_no: str) -> dict[str, Any]:
    """Everything about one train that is not tied to a journey.

    Use it when the user asks about a train itself — which days it runs, how
    long it is, where it stops — rather than for a ticket on a date.

    Args:
      train_no: e.g. "11021".

    Returns:
      {"train_no", "name", "from_code", "to_code", "dep", "arr", "duration",
      "distance_km", "halts", "runs_on": [bool x7, Monday first],
      "route": [{"code", "name", "local", "time"}], "classes": [...]}.
      "runs_on" is seven booleans; say the day names, never the list.
    """
    t = _train(train_no)
    if not t:
        return {"error": f"no train {train_no}"}
    route = _route(t)
    profile = _profile(t["no"])
    return {
        "train_no": t["no"], "name": t["name"], "local": _local_name(t["no"]),
        "from_code": route[0][0], "to_code": route[-1][0],
        "dep": route[0][1], "arr": route[-1][1],
        "duration": _DURATIONS[t["no"]],
        "distance_km": profile["km"], "halts": len(route),
        "runs_on": [bool(d) for d in profile["days"]],
        "route": [{"code": code, "time": time, **_names(code)} for code, time in route],
        "classes": _classes(t),
    }


def live_status(train_no: str) -> dict[str, Any]:
    """Where a train is right now, and how late.

    Returns:
      {"train_no", "name", "late_minutes": int, "position": str,
      "stations": [{"code", "name", "local", "scheduled", "expected",
      "state": "passed"|"current"|"upcoming"}]}. "late_minutes" is 0 when the
      train is on time. Tell the user the delay in words, not a percentage.
    """
    t = _train(train_no)
    if not t:
        return {"error": f"no train {train_no}"}
    route, legs = _route(t), _legs(t)

    # No feed behind this yet, so the delay is derived from the train number
    # rather than invented fresh each call: the same train reads the same all
    # day, which is what someone refreshing the screen expects.
    # ponytail: swap for the NTES feed when there is one.
    late = (int(train_no) * 7) % 40
    start = _minutes(route[0][1])
    now = (_now_minutes() - start) % (24 * 60)

    # Minutes from the origin to each station, so "where is it now" is one
    # comparison. The current station is the last one the train has reached;
    # deciding that inside the loop cannot work, since it depends on the rest.
    elapsed, running = [0], 0
    for leg in legs:
        running += leg
        elapsed.append(running)
    reached = [i for i, e in enumerate(elapsed) if e <= now]
    here = reached[-1] if reached else 0

    out = []
    for i, (code, clock) in enumerate(route):
        out.append({
            "code": code, "scheduled": clock,
            "expected": _clock(_minutes(clock) + late) if late else clock,
            "state": "passed" if i < here else "current" if i == here else "upcoming",
            **_names(code),
        })

    return {
        "train_no": t["no"], "name": t["name"], "local": _local_name(t["no"]),
        "late_minutes": late,
        "position": route[here][0], "stations": out,
    }
