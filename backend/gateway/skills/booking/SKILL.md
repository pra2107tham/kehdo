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
Show a `text` reply that names: train number and name, date, from and to
station, class, every passenger, and the total fare from `get_fare`. Say out
loud that tapping Confirm will book and pay.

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
