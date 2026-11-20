"""Does station matching actually work in Hindi and Marathi?

docs/01-architecture.md §13 risk #5 asks for this and it had never been run.
The bar: the right station in the candidate list, because the agent shows a few
and the user confirms (docs/03-mvp-design.md:16). "Top 1" is the stricter
measure of whether we can skip the question entirely.

    python -m tools_service.eval_stations
"""

from __future__ import annotations

from .stations import lookup

# (what a person says, the code it must find). Devanagari and Marathi spellings,
# romanisations, colloquial names and ordinary misspellings — the ways people
# actually ask, not the ways a database writes things down.
CASES: list[tuple[str, str]] = [
    # Devanagari, Hindi
    ("मुंबई", "CSMT"), ("दादर", "DR"), ("तिरुपति", "TPTY"), ("दिल्ली", "NDLS"),
    ("नई दिल्ली", "NDLS"), ("वाराणसी", "BSB"), ("बनारस", "BSB"),
    ("कानपुर", "CNB"), ("गोरखपुर", "GKP"), ("पटना", "PNBE"),
    ("लखनऊ", "LKO"), ("जयपुर", "JP"), ("भोपाल", "BPL"), ("आगरा", "AGC"),
    ("हावड़ा", "HWH"), ("अहमदाबाद", "ADI"), ("सूरत", "ST"),
    # Devanagari, Marathi
    ("ठाणे", "TNA"), ("पुणे", "PUNE"), ("नाशिक", "NK"), ("नागपूर", "NGP"),
    ("कल्याण", "KYN"), ("औरंगाबाद", "AWB"), ("सोलापूर", "SUR"),
    # Romanised, as typed or transcribed by ASR
    ("Mumbai", "CSMT"), ("Dadar", "DR"), ("Tirupati", "TPTY"),
    ("Thane", "TNA"), ("Pune", "PUNE"), ("Nashik", "NK"),
    ("Varanasi", "BSB"), ("Kanpur", "CNB"), ("Howrah", "HWH"),
    ("Jodhpur", "JU"), ("Coimbatore", "CBE"), ("Madurai", "MDU"),
    ("Guwahati", "GHY"), ("Secunderabad", "SC"), ("Bengaluru", "SBC"),
    # Misspellings and alternative romanisations
    ("Tirupathi", "TPTY"), ("Varanasee", "BSB"), ("Nasik", "NK"),
    ("Kanpoor", "CNB"), ("Secundrabad", "SC"), ("Ahmadabad", "ADI"),
    ("Thana", "TNA"), ("Bombay", "CSMT"), ("Poona", "PUNE"),
]


def run() -> tuple[int, int, int]:
    top1 = found = 0
    misses: list[str] = []
    for said, code in CASES:
        got = [c["code"] for c in lookup(said)["candidates"]]
        if got[:1] == [code]:
            top1 += 1
        if code in got:
            found += 1
        else:
            misses.append(f"  {said:16} want {code:6} got {got[:3]}")

    n = len(CASES)
    print(f"station matching over {n} phrases")
    print(f"  in candidates : {found}/{n}  ({found / n:.0%})")
    print(f"  top 1         : {top1}/{n}  ({top1 / n:.0%})")
    if misses:
        print("misses:")
        print("\n".join(misses))
    return top1, found, n


if __name__ == "__main__":
    run()
