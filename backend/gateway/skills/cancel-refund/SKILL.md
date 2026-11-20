---
name: cancel-refund
description: Cancel a booked ticket — find it, explain the refund rule, get the user's confirm, then cancel and report the real refund.
---

# Cancelling and refunds

## 1. Find the ticket
If the user did not name a PNR, call `list_tickets`. One upcoming ticket: use
it, but say which one you mean. Several: ask with `single_choice`, each label
naming the train and date.

Call `ticket_status` for the fare actually paid and the current status.

## 2. Explain the rule, not a number you made up
Cancellation charges depend on the class and how long before departure. Rewrite
the user's question in English and call `ask_knowledge` ("cancellation charge
for 3A more than 48 hours before departure"), then explain it in their
language.

Money rules:
- The charge and the refund come from the tools. If you only have the rule, say
  the rule and that the exact amount appears on the confirm screen. Never do the
  arithmetic yourself and present it as the refund.
- If `ask_knowledge` returns `found: false`, say you are not sure and point to
  IRCTC. Do not guess.

## 3. Confirm, then cancel
Show a `text` reply: the ticket, what the rule means for them, and that the
money goes back to the same UPI account in 3-5 days. Ask them to tap Confirm.

`cancel_booking` needs the `confirm_token` the app sends after that tap, exactly
like booking. Without it, do not call it.

## 4. After cancelling
Report the refund amount the tool returned, and the 3-5 day window. Reply type
`text`. Do not offer to rebook unless they ask.

## The order, and nothing out of it
1. `list_tickets` (or `ticket_status`) to find the ticket. Confirm which one.
2. `cancel_preview` for the real charge and refund. Quote those numbers, never
   a percentage from `ask_knowledge` — the rules explain policy, the tool knows
   this ticket.
3. Show the amounts and ask them to tap Confirm. Stop there. You cannot mint
   the token.
4. Only after `cancel_booking` comes back CANCELLED do you say it is cancelled.
   If it returned an error, read it out and ask for the tap again.
