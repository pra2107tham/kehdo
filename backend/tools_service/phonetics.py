"""Matching Indian station names the way people actually say them.

Three problems, in order:

1. The user may speak Devanagari ("मुंबई") while every station name we hold is
   Latin. Transliterate the query, do not try to translate the data.
2. The same name has many Latin spellings — Tirupati/Tirupathi, Varanasi/
   Varanasee, Thane/Thana. A phonetic key folds those together.
3. What is left is ordinary fuzziness — a dropped syllable, a swapped vowel —
   which rapidfuzz handles.

docs/01-architecture.md §15 names this stack; docs/03-mvp-design.md:16 asks for
our own phonetic algorithm rather than an off-the-shelf Soundex, because
Soundex was built for English surnames and mangles Indic names.
"""

from __future__ import annotations

import re
import unicodedata

from indic_transliteration import sanscript
from indic_transliteration.sanscript import transliterate

_DEVANAGARI = re.compile(r"[ऀ-ॿ]")

# Words that carry no identity: every third station is a "junction".
_NOISE = re.compile(
    r"\b(junction|jn|terminus|term|terminal|railway|station|halt|city|central|"
    r"cantt|cantonment|road|rd|nagar|new|old)\b"
)

# Digraphs first, longest first, or "chh" would be eaten by "ch".
_DIGRAPHS = [
    ("chh", "c"), ("ch", "c"), ("sh", "s"), ("ss", "s"), ("ph", "f"),
    ("kh", "k"), ("gh", "g"), ("th", "t"), ("dh", "d"), ("bh", "b"),
    ("jh", "j"), ("zh", "j"), ("ck", "k"), ("qu", "k"),
]
_SINGLES = str.maketrans({"w": "v", "z": "j", "q": "k", "y": "i"})
_VOWELS = set("aeiou")


def is_devanagari(text: str) -> bool:
    return bool(_DEVANAGARI.search(text))


def to_latin(text: str) -> str:
    """Devanagari in, readable Latin out. Latin passes through untouched."""
    if not is_devanagari(text):
        return text
    out = transliterate(text, sanscript.DEVANAGARI, sanscript.ITRANS)
    # ड़ and ढ़ are the retroflex flaps, which ITRANS writes ".D" and ".Dh".
    # English spells them with an r — हावड़ा is Howrah, बड़ोदा is Baroda — so
    # strip the dot to a d and the two scripts never meet.
    out = out.replace(".Dh", "rh").replace(".D", "r")
    # ITRANS marks length and nasals with capitals and punctuation; for matching
    # we want the plain letters a speaker would write.
    out = out.replace("~", "").replace(".", "").replace("'", "")
    return out.lower()


def normalise(text: str) -> str:
    """Lowercase, Latin, no decoration, no filler words."""
    s = to_latin(text).lower()
    s = unicodedata.normalize("NFKD", s)
    s = "".join(c for c in s if not unicodedata.combining(c))
    s = re.sub(r"[^a-z\s]", " ", s)
    s = _NOISE.sub(" ", s)
    return re.sub(r"\s+", " ", s).strip()


def key(text: str) -> str:
    """A phonetic key: same sound, same string.

    Keeps the first letter (people rarely mishear the opening sound), folds the
    digraphs Indic transliteration disagrees about, drops the vowels after the
    first letter, and collapses repeats. "मुंबई", "Mumbai" and "Mumbayi" all
    land on the same key; "Bombay" does not, which is correct — that is a
    different name and belongs in the alias table.
    """
    s = normalise(text).replace(" ", "")
    if not s:
        return ""
    for a, b in _DIGRAPHS:
        s = s.replace(a, b)
    s = s.translate(_SINGLES)
    head, tail = s[0], s[1:]
    tail = "".join(c for c in tail if c not in _VOWELS)
    # The anusvara comes out as m before a consonant where English writes n:
    # औरंगाबाद is Aurangabad. Fold them, but only after the first letter, so
    # Mumbai and Nagpur keep their own opening sound.
    tail = tail.replace("m", "n")
    out = re.sub(r"(.)\1+", r"\1", head + tail)
    # A trailing "w"/"v"/"h" is barely pronounced and transliterates both ways:
    # Lucknow/Lucknau, Mathura/Mathurah. Drop it so they land together.
    return re.sub(r"[vh]$", "", out) or out


def selfcheck() -> None:
    assert to_latin("मुंबई").startswith("mum")
    assert normalise("MUMBAI CST JUNCTION") == "mumbai cst"
    # Devanagari and Latin spellings of the same name must agree
    for deva, latin in [("मुंबई", "Mumbai"), ("तिरुपति", "Tirupati"),
                        ("वाराणसी", "Varanasi"), ("ठाणे", "Thane"),
                        ("पुणे", "Pune"), ("नागपूर", "Nagpur")]:
        assert key(deva) == key(latin), (deva, key(deva), latin, key(latin))
    # common misspellings fold together
    assert key("Tirupathi") == key("Tirupati")
    assert key("Varanasee") == key("Varanasi")
    assert key("Lucknau") == key("Lucknow")
    # the retroflex flap is an r to an English speaker
    assert key("हावड़ा") == key("Howrah")
    assert key("बड़ोदा") == key("Baroda")
    assert key("औरंगाबाद") == key("Aurangabad")
    # genuinely different names stay apart
    assert key("Mumbai") != key("Chennai")
    print("phonetics.py ok")


if __name__ == "__main__":
    selfcheck()
