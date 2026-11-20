---
name: train-search
description: Find trains between two places the user named in Hindi or Marathi — resolve stations, decide when to ask, fan out over a city's stations, merge duplicates and show the list.
---

# Finding trains

## 1. Resolve both ends first
Call `find_stations` for the origin and the destination **in the same step**
(they do not depend on each other). Pass the place as the user said it; the tool
handles Hindi, Marathi and spelling variants.

Read the candidates:
- **One station** for that place: use it. Do not ask.
- **Several stations in the same city** (Mumbai: CSMT, DR, LTT, BDTS, TNA, KYN):
  ask once, with `single_choice` — the two or three busiest, plus one option
  for all of them: label "सभी <city_local> स्टेशन" ("सभी मुंबई स्टेशन"), value
  `ALL_MUMBAI`. Label each station by its `local` name with the code after it,
  "दादर (DR)". Most people do not know or care which terminus their train
  leaves from, so always offer the "all" option.
- **Candidates in different cities** (an ambiguous name): ask which city, with
  the state in the label to tell them apart.

## 2. The date
Resolve what the user said into YYYY-MM-DD yourself: "kal" = tomorrow,
"parso" = day after, a weekday name = the next such day.

If they named no date, ask with `single_choice` and offer exactly these four,
in this order:

- `{"label": "आज", "value": "<today as YYYY-MM-DD>"}`
- `{"label": "कल", "value": "<tomorrow>"}`
- `{"label": "परसों", "value": "<day after>"}`
- `{"label": "कोई और तारीख़", "value": "PICK_DATE"}`

`PICK_DATE` is special: the app opens a date picker and sends the chosen date
back as a plain YYYY-MM-DD. Always include it — someone travelling next month
cannot answer "today, tomorrow, day after".

## 3. Fan out
Once you have the origin codes and the destination code, call `search_trains`
once per origin code, all in the same step. For `ALL_MUMBAI` that is one call
per station in the cluster.

## 4. Merge before you show
The same train appears from several stations in the cluster, and some trains run
on only a few days.
- Dedupe on `train_no` + date. Keep the row whose `from_code` the user can
  actually use; if several, keep the earliest departure.
- Drop trains that do not run on that date.
- Sort by departure time.
- Show at most five. If more match, say how many you found and that these are
  the handiest.

## 5. Showing them
One `ui_reply` of type `list`. Per item: train number and name in the title,
"Dadar 15:35 → Tirupati 21:40 · 30h 05m" in the subtitle, the cheapest fare as
the badge, seat availability as the note. `value` is the train number.

Availability is always the tool's own words — "seats available", "RAC",
"waiting list". Never a percentage, never a chance of confirmation: we have no
such data.

If nothing matches, say so plainly and offer the nearest alternative you can
see (another date, another station), as a `single_choice`.

## Never pick the train
Show the trains and stop. The user taps one. Do not price, book or carry on
with a train they have not chosen, however obvious the best option looks.
The same goes for the class and the passenger count: offer, then wait.
