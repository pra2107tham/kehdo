"""Railway rules, answered in English for the agent to explain natively."""

from __future__ import annotations

from typing import Any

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
