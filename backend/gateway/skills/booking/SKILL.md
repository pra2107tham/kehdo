---
name: booking
description: Turn a chosen train into a ticket — class and fare, passenger details, review, the confirm token, then create_booking.
---

# Booking a ticket

## 1. Class and price
The user picked a train. Call `check_availability` and `get_fare` for its
classes in one step, then show the classes as a `single_choice`: class name,
fare, availability in the tool's words. Sleeper and 3A first — that is what
most people want.

## 2. Passengers
Ask how many are travelling (`single_choice`, 1-4 plus "more"), then collect
each passenger's name, age and gender. Ask with `text` replies, one passenger at
a time, and read back what you heard so a mis-heard name gets fixed early.
Keep the collected passengers in your working notes for the review.

## 3. Review — always before money
Pass `journey` to `ui_reply`, with the train, both stations, the date, the
class, every passenger, and the total fare from `get_fare`. The app lays those
out as a card, so `text` is one short sentence asking them to check and
confirm — not the booking written out again. Offer Confirm and Cancel as the
two options. Say out loud that tapping Confirm will book and pay.

The spoken line may name the figures; the screen must not repeat them as
prose. A paragraph of details is the one thing this screen is not for.

Those fields are printed as you write them, so they are in the user's
language and read the way you would say them: "छत्रपति शिवाजी महाराज टर्मिनस
(CSMT)", not "CSMT"; "21 नवंबर 2026", not "2026-11-21"; the class with its
code, "स्लीपर (SL)". A saved passenger carries a `local` name — use it, not
the Latin `name`, or the one line on this screen that is a person's own name
is the one line they cannot read. `fare` is the only number — whole rupees,
no symbol.

Name the two options `CONFIRM` and `CANCEL`. Confirm is the money tap and the
app watches for that name; call it something else and the button does nothing.
The value is the only English on this screen: label them in the user's
language ("हाँ, बुक कीजिए" and "अभी नहीं"), and do not put the word CONFIRM in
the sentence either — they read the button, not a code.

## 4. The confirm token
Stop there. You cannot book from your own decision.

When the user taps Confirm, the app sends you a `confirm_token`. Only then call
`create_booking` with the draft and that token. If you call it without one it
will fail, and rightly so.

If the user changes anything after the review — date, train, a passenger — the
old token is dead. Redo the review and get a fresh confirm.

## 5. After booking
`create_booking` returns the PNR and status. Tell them the PNR, the coach and
berth if there is one, and that the ticket is in "My tickets". Reply type
`text`. Do not read the PNR as one long number; group it.

If it fails (train full, payment declined in the mock), say what happened and
offer the next best option you already have — another class, another train from
the list — as a `single_choice`.
