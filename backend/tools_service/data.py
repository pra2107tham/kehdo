"""Shared data for the tools service.

Stub data standing in for the real sources (docs/01-architecture.md §11):
datameet/railways for stations and timetables, a mock IRCTC adapter for
booking. The shapes are the ones the real tools will return, so swapping the
source does not touch the agent.
"""

from __future__ import annotations

import secrets
from typing import Any, Optional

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
    {"code": "HWH", "name": "Howrah Junction", "local": "हावड़ा जंक्शन",
     "city": "Kolkata", "aliases": ["howrah", "kolkata", "calcutta", "हावड़ा",
                                    "कोलकाता", "कलकत्ता"]},
]

# The city name the user reads, for "all stations in <city>" options.
_CITY_LOCAL = {
    "Mumbai": "मुंबई", "Tirupati": "तिरुपति", "Delhi": "दिल्ली", "Pune": "पुणे",
    "Nashik": "नाशिक", "Nagpur": "नागपूर", "Bengaluru": "बेंगलुरु",
    "Hyderabad": "हैदराबाद", "Chennai": "चेन्नई", "Ahmedabad": "अहमदाबाद",
    "Surat": "सूरत", "Jaipur": "जयपुर", "Varanasi": "वाराणसी",
    "Lucknow": "लखनऊ", "Patna": "पटना", "Bhopal": "भोपाल",
    "Kolkata": "कोलकाता",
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
    "Kolkata": ["kolkata", "calcutta", "howrah", "कोलकाता", "कलकत्ता", "हावड़ा"],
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
    # Added because these pairs returned nothing at all: Delhi-Jaipur,
    # Delhi-Patna, Delhi-Kolkata and Chennai-Bengaluru are among the first
    # routes anyone tries, and Kolkata had no station in the table either.
    # Day trains, so chair car rather than sleeper — the class list is what
    # the review screen offers, and offering a berth on a five-hour Shatabdi
    # reads as fiction.
    {"no": "12015", "dest": "JP", "name": "Ajmer Shatabdi", "arr": "10:40",
     "stops": [("NDLS", "06:05")],
     "classes": [
         {"code": "CC", "label": "Chair Car", "fare": 835, "availability": "seats available"},
         {"code": "EC", "label": "Executive", "fare": 1670, "availability": "seats available"},
     ]},
    {"no": "12302", "dest": "HWH", "name": "Howrah Rajdhani", "arr": "09:55",
     "stops": [("NDLS", "16:55"), ("PNBE", "05:00")],
     "classes": [
         {"code": "3A", "label": "AC 3 Tier", "fare": 2640, "availability": "seats available"},
         {"code": "2A", "label": "AC 2 Tier", "fare": 3820, "availability": "waiting list 6"},
         {"code": "1A", "label": "AC First", "fare": 6410, "availability": "RAC"},
     ]},
    {"no": "12007", "dest": "SBC", "name": "Mysuru Shatabdi", "arr": "11:00",
     "stops": [("MAS", "06:00")],
     "classes": [
         {"code": "CC", "label": "Chair Car", "fare": 790, "availability": "seats available"},
         {"code": "EC", "label": "Executive", "fare": 1545, "availability": "RAC"},
     ]},
    {"no": "12161", "dest": "MAS", "name": "CSMT Chennai Express", "arr": "17:30",
     "stops": [("CSMT", "20:10"), ("DR", "20:28"), ("PUNE", "00:15")],
     "classes": [
         {"code": "SL", "label": "Sleeper", "fare": 695, "availability": "seats available"},
         {"code": "3A", "label": "AC 3 Tier", "fare": 1865, "availability": "waiting list 14"},
         {"code": "2A", "label": "AC 2 Tier", "fare": 2710, "availability": "RAC"},
     ]},
]

_DURATIONS = {
    "11021": "23h 35m", "17221": "25h 35m", "12163": "22h 35m", "11042": "25h 05m",
    "12951": "15h 35m", "12137": "15h 35m", "11007": "04h 00m", "12124": "03h 15m",
    "12290": "09h 50m", "12618": "20h 15m", "12559": "13h 45m", "12802": "16h 10m",
    "12627": "23h 15m", "12701": "10h 25m", "12009": "07h 15m", "12955": "11h 20m",
    "12015": "04h 35m", "12302": "17h 00m", "12007": "05h 00m", "12161": "21h 20m",
}


# A train was a few origin-side stops plus one destination, so only
# "stop -> that destination" ever matched: every return journey and every
# intermediate pair came back empty ("no trains Delhi to Mumbai"). Give each
# train its whole route instead, and pair it with the return service Indian
# Railways actually runs under the next number up (12951 down, 12952 up).
def _minutes(hhmm: str) -> int:
    h, m = hhmm.split(":")
    return int(h) * 60 + int(m)


def _clock(minutes: int) -> str:
    return f"{minutes // 60 % 24:02d}:{minutes % 60:02d}"


def _route(t: dict[str, Any]) -> list[tuple[str, str]]:
    """Origin-side stops plus the destination, in order."""
    return [*t["stops"], (t["dest"], t["arr"])]


def _legs(t: dict[str, Any]) -> list[int]:
    """Minutes spent on each leg of a train's route.

    Clock times alone cannot say how long a leg is once the train runs past
    midnight — a 25-hour run to Tirupati arriving 00:55 looks like 47 minutes.
    The gaps between known stops are short enough to read off the clock; the
    last unbroken run to the destination is whatever the booked duration has
    left over, which is the only place the days are recorded.
    """
    route = _route(t)
    gaps = [(_minutes(b) - _minutes(a)) % (24 * 60) for (_, a), (_, b) in zip(route, route[1:])]
    hours, _, mins = _DURATIONS[t["no"]].partition("h ")
    gaps[-1] = max(int(hours) * 60 + int(mins.rstrip("m")) - sum(gaps[:-1]), gaps[-1])
    return gaps


def _return_service(t: dict[str, Any]) -> dict[str, Any]:
    """The same train coming back: route reversed, leg times mirrored.

    The pair leaves its far end at the same clock time it leaves here, which is
    how most of these services actually run. Times stay placeholders like the
    rest of this table.
    """
    route = _route(t)
    back, clock = [], _minutes(route[0][1])
    for (code, _), gap in zip(reversed(route), [*reversed(_legs(t)), 0]):
        back.append((code, _clock(clock)))
        clock += gap
    no = str(int(t["no"]) + (1 if int(t["no"]) % 2 else -1))
    return {"no": no, "name": t["name"], "dest": back[-1][0], "arr": back[-1][1],
            "stops": back[:-1], "classes": t["classes"]}


_TRAINS += [_return_service(t) for t in list(_TRAINS)]
_DURATIONS |= {t["no"]: _DURATIONS[str(int(t["no"]) + (1 if int(t["no"]) % 2 else -1))]
               for t in _TRAINS if t["no"] not in _DURATIONS}


# What the tap screens show beyond a search result: which days the train runs
# (Monday first), how far it goes, and how many halts. Placeholders like the
# rest of this table. A return service inherits its partner's figures.
_PROFILE = {
    "11021": {"days": [0, 1, 1, 0, 0, 1, 0], "km": 1284},
    "17221": {"days": [1, 0, 0, 1, 0, 0, 1], "km": 1262},
    "12163": {"days": [1, 1, 1, 1, 1, 1, 1], "km": 1284},
    "11042": {"days": [0, 0, 1, 0, 0, 0, 1], "km": 1301},
    "12951": {"days": [1, 1, 1, 1, 1, 1, 1], "km": 1384},
    "12137": {"days": [1, 1, 1, 1, 1, 1, 1], "km": 1534},
    "11007": {"days": [1, 1, 1, 1, 1, 1, 1], "km": 192},
    "12124": {"days": [1, 1, 1, 1, 1, 1, 0], "km": 192},
    "12290": {"days": [0, 1, 0, 1, 0, 1, 0], "km": 837},
    "12618": {"days": [1, 1, 1, 1, 1, 1, 1], "km": 1984},
    "12559": {"days": [1, 1, 1, 1, 1, 1, 1], "km": 764},
    "12802": {"days": [1, 1, 1, 1, 1, 1, 1], "km": 795},
    "12627": {"days": [1, 1, 1, 1, 1, 1, 1], "km": 2444},
    "12701": {"days": [1, 1, 1, 1, 1, 1, 1], "km": 708},
    "12009": {"days": [1, 1, 1, 1, 1, 1, 0], "km": 493},
    "12955": {"days": [1, 1, 1, 1, 1, 1, 1], "km": 1158},
    "12015": {"days": [1, 1, 1, 1, 1, 1, 0], "km": 308},
    "12302": {"days": [1, 1, 1, 1, 1, 1, 1], "km": 1451},
    "12007": {"days": [1, 1, 1, 1, 1, 1, 1], "km": 362},
    "12161": {"days": [0, 1, 0, 1, 0, 1, 0], "km": 1279},
}


_CLASS_LOCAL = {
    "SL": "स्लीपर", "3A": "एसी 3 टियर", "2A": "एसी 2 टियर", "1A": "एसी फ़र्स्ट",
    "CC": "चेयर कार", "EC": "एग्ज़िक्यूटिव", "2S": "सेकंड सीटिंग",
}

_TRAIN_LOCAL = {
    "11021": "चालुक्य एक्सप्रेस",
    "17221": "एलटीटी तिरुपति एक्सप्रेस",
    "12163": "दादर तिरुपति सुपरफास्ट",
    "11042": "सीएसएमटी तिरुपति एक्सप्रेस",
    "12951": "मुंबई राजधानी",
    "12137": "पंजाब मेल",
    "11007": "डेक्कन एक्सप्रेस",
    "12124": "डेक्कन क्वीन",
    "12290": "नागपुर दुरंतो",
    "12618": "मंगला लक्षद्वीप एक्सप्रेस",
    "12559": "शिव गंगा एक्सप्रेस",
    "12802": "पुरुषोत्तम एक्सप्रेस",
    "12015": "अजमेर शताब्दी",
    "12302": "हावड़ा राजधानी",
    "12007": "मैसूरु शताब्दी",
    "12161": "सीएसएमटी चेन्नई एक्सप्रेस",
    "12627": "कर्नाटक एक्सप्रेस",
    "12701": "हुसैनसागर एक्सप्रेस",
    "12009": "शताब्दी एक्सप्रेस",
    "12955": "जयपुर सुपरफास्ट",
}


def _local_name(train_no: str) -> str:
    """The train's name in Devanagari; a return service shares its partner's."""
    pair = str(int(train_no) + (1 if int(train_no) % 2 else -1))
    return _TRAIN_LOCAL.get(train_no) or _TRAIN_LOCAL.get(pair) or ""


def _profile(train_no: str) -> dict[str, Any]:
    """Run days and distance, falling back to the paired service's."""
    pair = str(int(train_no) + (1 if int(train_no) % 2 else -1))
    return _PROFILE.get(train_no) or _PROFILE.get(pair) or {"days": [1] * 7, "km": 0}


def _station(code: str) -> Optional[dict[str, Any]]:
    return next((s for s in _STATIONS if s["code"] == code.upper()), None)


# Bookings made in this process. The real service keeps these in Postgres;
# what matters here is that a ticket the user just bought is the ticket they
# see, instead of a fixture that contradicts them.
_TICKETS: dict[str, dict[str, Any]] = {
    "8412330071": {
        "pnr": "8412330071", "train_no": "11021", "name": "Chalukya Express",
        "local": "चालुक्य एक्सप्रेस",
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
