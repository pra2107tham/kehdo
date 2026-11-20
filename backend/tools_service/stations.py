"""Every station in India, searchable in Hindi, Marathi or English.

The curated entries in data.py stay authoritative: they carry the Devanagari
names, the hand-checked city clusters and the aliases that matter for the demo
(docs/AGENTS.md §7). The datameet snapshot fills in the other ~9,000 stations
so a user from a city we never thought about still gets an answer.

Order of attack in `lookup`, cheapest first: station code, curated city alias,
exact phonetic key, city cluster, then fuzzy. Each step is a different way the
same place can be named.
"""

from __future__ import annotations

import json
from collections import Counter, defaultdict
from functools import lru_cache
from pathlib import Path
from typing import Any

from rapidfuzz import fuzz, process

from . import phonetics
from .data import _CITY_ALIASES, _CITY_LOCAL, _STATIONS

_DATASET = Path(__file__).resolve().parent.parent / "data" / "stations.json"
MAX_CANDIDATES = 6
# Measured, not guessed: every misspelling of a real place we tried already
# matches on the phonetic key, so fuzzy is only the safety net. Nonsense peaked
# at 91 ("narnia central" -> Arnia) while the best fuzzy-only real match scored
# 95, so 92 separates them. Lower this and the agent starts offering Jajau to
# someone who said "zzzz".
FUZZY_FLOOR = 92


def _titlecase(name: str) -> str:
    """The snapshot shouts: MUMBAI CST. Users should not be shouted at."""
    return " ".join(w.capitalize() if len(w) > 2 else w.upper() for w in name.split())


def _load() -> list[dict[str, Any]]:
    rows: list[dict[str, Any]] = []
    seen: set[str] = set()

    for s in _STATIONS:
        rows.append({
            "code": s["code"], "name": s["name"], "local": s["local"],
            "city": s["city"], "state": None, "curated": True,
            # The names people actually use for this station, in any script.
            "aliases": [s["local"], *s.get("aliases", [])],
        })
        seen.add(s["code"])

    if not _DATASET.exists():  # the agent still works on the curated set alone
        return rows

    raw = json.loads(_DATASET.read_text())["features"]
    props = [f["properties"] for f in raw]

    # No reliable city field in the snapshot, so infer one: a first word shared
    # by several stations is a city ("MUMBAI CST", "MUMBAI DADAR CENTRAL"),
    # while a lone station is its own city.
    heads = Counter(p["name"].split()[0] for p in props if p.get("name"))

    for p in props:
        code, name = p.get("code"), p.get("name")
        if not code or not name or code in seen:
            continue
        seen.add(code)
        head = name.split()[0]
        if p.get("address"):
            city = p["address"].split(",")[0].strip()
        elif heads[head] >= 2 and len(head) > 3:
            city = _titlecase(head)
        else:
            city = _titlecase(name)
        rows.append({
            "code": code, "name": _titlecase(name), "local": None,
            "city": city, "state": p.get("state"), "curated": False,
            "aliases": [],
        })
    return rows


STATIONS: list[dict[str, Any]] = _load()

_BY_CODE = {s["code"].upper(): s for s in STATIONS}
_BY_KEY: dict[str, list[dict[str, Any]]] = defaultdict(list)
_BY_CITY: dict[str, list[dict[str, Any]]] = defaultdict(list)
_BY_NORM: dict[str, list[dict[str, Any]]] = defaultdict(list)
_BY_CITY_NORM: dict[str, list[dict[str, Any]]] = defaultdict(list)
_NAMES: list[str] = []

for _s in STATIONS:
    _s["_norm"] = phonetics.normalise(_s["name"])
    _s["_key"] = phonetics.key(_s["name"])
    _BY_KEY[_s["_key"]].append(_s)
    _BY_CITY[phonetics.key(_s["city"])].append(_s)
    _BY_NORM[_s["_norm"]].append(_s)
    _BY_CITY_NORM[phonetics.normalise(_s["city"])].append(_s)
    _NAMES.append(_s["_norm"])
    # An alias is as good as the name: "नई दिल्ली" and "बनारस" are what people
    # say, and only the curated entries know them.
    for _a in _s.get("aliases") or []:
        if not _a:
            continue
        _BY_NORM[phonetics.normalise(_a)].append(_s)
        _BY_KEY[phonetics.key(_a)].append(_s)


def by_code(code: str) -> dict[str, Any] | None:
    """One station by its code, or None."""
    s = _BY_CODE.get(code.upper())
    return _out(s) if s else None


def _out(s: dict[str, Any]) -> dict[str, Any]:
    return {
        "code": s["code"],
        "name": s["name"],
        "local": s["local"],
        "city": s["city"],
        "city_local": _CITY_LOCAL.get(s["city"], s["city"]),
    }


def _rank(hits: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Curated stations first — they are the ones with Devanagari names and
    verified clusters — then the rest in the order they were found."""
    seen, out = set(), []
    for s in sorted(hits, key=lambda s: not s["curated"]):
        if s["code"] not in seen:
            seen.add(s["code"])
            out.append(s)
    return out


@lru_cache(maxsize=512)
def _city_for(query_norm: str) -> str | None:
    for city, aliases in _CITY_ALIASES.items():
        if query_norm == city.lower() or query_norm in [phonetics.normalise(a) for a in aliases]:
            return city
    return None


def lookup(query: str) -> dict[str, Any]:
    """Candidates for a place, however it was said.

    Scored rather than first-past-the-post: the same query can match a name
    exactly, a city phonetically and a dozen others fuzzily, and the best of
    those should win. Ordering by which index happened to be consulted first
    once offered "MDR 89" — a road marker — to someone asking for Madurai.
    """
    q = query.strip()
    norm = phonetics.normalise(q)
    if not norm:
        return {"candidates": [], "city": None, "city_local": None}

    # A station code, said or typed outright.
    if len(q) <= 5 and q.upper() in _BY_CODE:
        hit = _BY_CODE[q.upper()]
        return {"candidates": [_out(hit)], "city": hit["city"],
                "city_local": _CITY_LOCAL.get(hit["city"])}

    # A curated city: the Mumbai cluster and friends, hand-checked.
    if city := _city_for(norm):
        hits = [s for s in STATIONS if s["curated"] and s["city"] == city]
        return {"candidates": [_out(s) for s in hits], "city": city,
                "city_local": _CITY_LOCAL.get(city)}

    best: dict[str, tuple[float, dict[str, Any]]] = {}

    def offer(station: dict[str, Any], score: float) -> None:
        # Curated entries carry Devanagari names and verified clusters, so they
        # win a tie — but they do not outrank a better match.
        score += 3 if station["curated"] else 0
        if best.get(station["code"], (0.0,))[0] < score:
            best[station["code"]] = (score, station)

    for s in _BY_NORM.get(norm, []):
        offer(s, 100)
    for s in _BY_CITY_NORM.get(norm, []):
        offer(s, 94)

    # A key of one sound ("zzzz" collapses to "j") matches a tenth of India.
    qkey = phonetics.key(q)
    if len(qkey) >= 2:
        # Many names share a key — "lkn" is both Lucknow and Lal Kuan — so
        # break the tie on how close the spelling actually is.
        for s in _BY_KEY.get(qkey, []):
            offer(s, 88 + fuzz.ratio(norm, s["_norm"]) / 20)
        for s in _BY_CITY.get(qkey, []):
            offer(s, 84 + fuzz.ratio(norm, phonetics.normalise(s["city"])) / 20)

    for _, score, idx in process.extract(
        norm, _NAMES, scorer=fuzz.WRatio, limit=12, score_cutoff=FUZZY_FLOOR
    ):
        # Capped below an exact name match: a 100 from WRatio on a substring is
        # not the same thing as the name itself.
        offer(STATIONS[idx], min(float(score), 93))

    ranked = [s for _, s in sorted(best.values(), key=lambda p: -p[0])][:MAX_CANDIDATES]
    if not ranked:
        return {"candidates": [], "city": None, "city_local": None}

    cities = {s["city"] for s in ranked}
    city = ranked[0]["city"] if len(cities) == 1 else None
    return {"candidates": [_out(s) for s in ranked], "city": city,
            "city_local": _CITY_LOCAL.get(city) if city else None}


def selfcheck() -> None:
    assert len(STATIONS) > 8000, len(STATIONS)
    # the demo cluster is untouched by the long tail
    assert len(lookup("मुंबई")["candidates"]) == 6
    assert lookup("मुंबई")["city"] == "Mumbai"
    assert [c["code"] for c in lookup("तिरुपति")["candidates"]][:1] == ["TPTY"]
    assert [c["code"] for c in lookup("Dadar")["candidates"]][:1] == ["DR"]
    # the long tail now answers at all, in either script
    for q in ["Kanpur", "Gorakhpur", "कानपुर", "गोरखपुर", "Madurai", "Guwahati"]:
        assert lookup(q)["candidates"], q
    # a code still works
    assert lookup("NDLS")["candidates"][0]["code"] == "NDLS"
    # nonsense returns nothing rather than the nearest station in India
    for junk in ["zzzz", "qqqq", "asdfgh", "blah blah"]:
        assert not lookup(junk)["candidates"], junk
    # "Narnia" is NOT junk: it really does sound like Naraina, a real station,
    # and offering it for the user to reject is the designed behaviour
    # (docs/03-mvp-design.md:16), not a false positive.
    assert lookup("Narnia")["candidates"][0]["code"] == "NRI"
    print(f"stations.py ok — {len(STATIONS)} stations")


if __name__ == "__main__":
    selfcheck()
