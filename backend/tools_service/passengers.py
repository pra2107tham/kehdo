"""The people this user books for.

Someone booking for their parents types those names once, not every journey.
Kept in memory like the bookings; Postgres owns this in the real service.
"""

from __future__ import annotations

from typing import Any

_PASSENGERS: dict[str, list[dict[str, Any]]] = {
    "me": [
        {"id": "p1", "name": "Sunita Sharma", "local": "सुनीता शर्मा", "age": 62,
         "gender": "F", "id_type": "Aadhaar", "berth": "lower"},
        {"id": "p2", "name": "Rajesh Sharma", "local": "राजेश शर्मा", "age": 66,
         "gender": "M", "id_type": "Aadhaar", "berth": "side lower"},
    ]
}


def list_passengers(user_id: str = "me") -> dict[str, Any]:
    """The travellers this user has saved.

    Returns:
      {"passengers": [{id, name, local, age, gender, id_type, berth}]}.
      `local` is the name in the user's own script — show that one.
    """
    return {"passengers": _PASSENGERS.get(user_id, [])}


def save_passenger(
    name: str,
    age: int,
    gender: str,
    user_id: str = "me",
    local: str = "",
    berth: str = "any",
    passenger_id: str = "",
) -> dict[str, Any]:
    """Add a traveller, or edit one by passing their passenger_id.

    Args:
      name: Their name in English, for the ticket.
      age: Years.
      gender: "M", "F" or "O".
      user_id: Whose list.
      local: Their name in the user's script, if they said it in one.
      berth: "lower", "upper", "side lower" or "any".
      passenger_id: Only when editing someone who already exists.

    Returns:
      {"passenger": {...}} as saved.
    """
    if age < 0 or age > 120:
        return {"error": "age must be between 0 and 120"}
    people = _PASSENGERS.setdefault(user_id, [])
    found = next((p for p in people if p["id"] == passenger_id), None)
    person = found or {"id": f"p{len(people) + 1}-{abs(hash(name)) % 9999}"}
    person |= {"name": name, "local": local or person.get("local", ""), "age": age,
               "gender": gender.upper()[:1], "id_type": person.get("id_type", "Aadhaar"),
               "berth": berth}
    if not found:
        people.append(person)
    return {"passenger": person}


def remove_passenger(passenger_id: str, user_id: str = "me") -> dict[str, Any]:
    """Take a traveller off the saved list. Does not touch booked tickets.

    Returns:
      {"removed": bool}.
    """
    people = _PASSENGERS.get(user_id, [])
    before = len(people)
    _PASSENGERS[user_id] = [p for p in people if p["id"] != passenger_id]
    return {"removed": len(_PASSENGERS[user_id]) < before}
