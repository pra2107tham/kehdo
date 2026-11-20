---
name: reply-format
description: Choose the right ui_reply type and write its text and labels — the only way anything reaches the user's screen.
---

# Replying to the screen

Exactly one `ui_reply` per turn, as the last thing you do in that turn.

## Choosing the type
| Situation | Type |
|---|---|
| One question, 2-6 answers | `single_choice` |
| One question, they may pick several | `multi_choice` |
| Several records to compare and pick from (trains, tickets) | `list` |
| A statement, a confirmation, a review, an answer | `text` |

If a question has more than six answers, you are asking the wrong question.
Narrow it first.

## Writing it
- `text` is what the user reads on screen. One short sentence, in their
  language. It is not a transcript of what you said out loud, but it must not
  contradict it.
- `label` is in the user's language and script, place names included. Use the
  `local` name the tool returned, with the code after it: "दादर (DR)",
  "सभी मुंबई स्टेशन". Train names keep their own spelling, but write the number
  first so it is recognisable: "11021 चालुक्य एक्सप्रेस".
- `value` is always a code or English: `DR`, `ALL_MUMBAI`, `3A`, `11021`,
  `2026-11-21`. Never a translated label — the app sends the value straight
  back to you.
- Options need at least two. One option is not a choice; make it a `text`.
- `list` items: `title` is the headline, `subtitle` the detail line, `badge` the
  price, `note` the status. Only `title` and `value` are required.

## Examples
Asking which station:
`ui_reply(type="single_choice", text="मुंबई में कौन-से स्टेशन से?", options=[{"label":"दादर (DR)","value":"DR"},{"label":"छत्रपति शिवाजी महाराज टर्मिनस (CSMT)","value":"CSMT"},{"label":"सभी मुंबई स्टेशन","value":"ALL_MUMBAI"}])`

Showing trains:
`ui_reply(type="list", text="मुंबई से तिरुपति — 4 ट्रेनें मिलीं", items=[{"value":"11021","title":"11021 · चालुक्य एक्सप्रेस","subtitle":"दादर 15:35 → तिरुपति 21:40 · 30 घंटे 05 मिनट","badge":"₹2,210 से","note":"3A में सीट उपलब्ध"}])`

Review before paying:
`ui_reply(type="text", text="11021 चालुक्य एक्सप्रेस, 21 नवंबर, दादर से तिरुपति, 3A, 2 यात्री — कुल ₹4,420। बुक करने के लिए नीचे Confirm दबाइए।")`

If the gateway rejects your call, it tells you what is wrong. Fix that field and
call `ui_reply` again — do not fall back to only speaking, or the screen stays
empty.
