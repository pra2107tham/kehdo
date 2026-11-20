# Kehdo: screen specs (WHAT each screen contains, not how it looks)

Created 2026-11-19. Scope = 2-day MVP (train, Hindi + Marathi, mock inventory). Companion: kehdo-mvp-design.md (decisions), kehdo-ui-screens.md (visual direction + Gemini prompt).
Status: content proposed by Claude from the confirmed M1 decisions; user said not to wait on UI approval. Items marked (ASSUMED) are not user-confirmed.

## Global rules (every screen)
- Every voice action has a tap equivalent. Mic is tap-to-talk, auto-stops on end of speech.
- Always show what was heard (transcript) and the details gathered so far as tappable chips.
- Money or cancellation = explicit confirm (voice "haan" or one button).
- Any term (RAC, waitlist, Tatkal, PNR) has a "samjhao" explain action.
- Every error has a recovery: retry, type instead, or go back.
- Copy is in the chosen language; native script (open question: Devanagari vs Hinglish).

## S-pre: Microphone permission (first voice use)
Contains: short reason ("बोलकर बुकिंग के लिए माइक चाहिए"), Allow button, "Not now, I'll type" button.
Voice: none. States: denied -> typed-input mode with a hint on how to enable later.

## S0 Language pick (first launch only)
Contains: wordmark; headline; Hindi and Marathi cards; "more languages" chips (Gujarati, Bengali, Tamil, Telugu, Kannada, Malayalam, Punjabi, Odia, Assamese, Urdu, Bhojpuri, Konkani); voice row ("say Hindi or Marathi"); Continue.
Actions: tap or say a language; tap chip; Continue.
States: non-live language selected -> "coming soon" note, Continue disabled. Default = Hindi.
Voice: she can say her language; app detects and selects it.

## S1 Home
Contains: wordmark; language pill; greeting; headline "कहाँ जाना है?"; big mic; rotating example phrases; compact search (From, To, Date, Search); "My tickets" link; (if a ticket is within 24h) a small "upcoming journey" strip (ASSUMED).
Actions: tap mic -> S2; fill form -> S3; My tickets; change language.
States: first-time (examples), returning (recent routes as chips, ASSUMED), offline banner.

## S2 Voice conversation (booking assistant)
Contains: back; listening status; language pill; chat: her transcript bubbles and AI replies; station-choice buttons when ambiguous; "booking card" (ट्रेन, कहाँ से, कहाँ तक, तारीख़, क्लास, यात्री) filling as she speaks, each chip tappable to edit; dock: type instead / mic / explain.
Gathers: origin, destination, date, optional train name, class, passenger count.
Behaviour: asks one missing item at a time; confirms ambiguous stations with 2-4 choices (spoken + buttons); resolves "kal", "parso", "agle Somvar"; when enough details exist it shows results (S3) by itself or on "dikhao".
States: listening, thinking, speaking, not understood ("maaf kijiye, dobara boliye"), silence timeout, interrupted (she can talk over the AI), no mic.
Edge: she changes her mind mid-sentence ("nahi, Pune"), mixes languages, gives a nickname for a station.

## S3 Train results
Contains: route + date header with edit; list of trains. Each card: train name + number, departure and arrival time, duration, from/to station, classes with price-from, availability in plain words.
Availability wording (examples): confirmed seat available; "RAC: बैठने की जगह मिलेगी, सोने की बर्थ बाद में"; "Waitlist: अभी सीट नहीं, कन्फर्म हो सकती है". No percentage chances shown (we have no data).
Actions: pick by tap or voice ("pehli wali"); filters: time of day, class; "samjhao" on any status.
States: loading, no trains (suggest next day), error with retry.

## S4 Class and fare detail
Contains: train summary; class options (Sleeper, 3A, 2A, 1A, CC as applicable) each with fare and availability in plain words; "समझाइए" sheet (explains RAC, waitlist, Tatkal, class differences, in her language); select class.
Actions: choose class (tap or voice), open explainer, continue.
Voice: she can ask "ye kya hota hai?" anywhere; AI answers from the rules knowledge base (RAG).

## S5 Passengers
Contains: saved passengers as cards; Add passenger; per passenger: name, age, gender, berth preference (optional); contact number for ticket updates; passenger count.
Actions: pick saved, add by voice ("naam Sunita, umar pachpan, mahila") or form; edit; remove.
Voice: AI asks missing fields one at a time. Saved passengers are stored only for her (privacy line: "saved details stay with you").

## S6 Review and confirm
Contains: summary (train, date, class, route, passengers, fare, availability status in words); read-aloud of the summary; Confirm; Change (goes back to the item).
Actions: say "haan" or tap Confirm; "badlo" to edit.
Rule: no booking proceeds without this explicit confirm.

## S6b Login / phone OTP (just before payment, confirmed)
Contains: phone number field, OTP field (6 digits), resend, "why we need this" line. IRCTC-style Aadhaar/OTP step is done by her on her own phone (roadmap; mocked in the build).
Actions: enter number by voice or keyboard; OTP read aloud by voice is NOT allowed (privacy): she types it or auto-read from SMS (ASSUMED).
States: wrong OTP, expired, too many attempts.

## S7 Payment
Contains: amount breakdown (fare, convenience fee (ASSUMED; business model not confirmed), total); Google Pay (UPI) button; cancel and go back.
States: processing, success, failed (retry / other method), timeout. Build uses Google Pay test mode or a mock screen.
Note: cards/netbanking via Google Pay are UNVERIFIED; show UPI only.

## S8 Ticket confirmation
Contains: success message read aloud; PNR (mock), train name + number, route, date and time, class, each passenger with status (confirmed / RAC / waitlist) and seat if confirmed; actions: share (WhatsApp), save, "read to me", Cancel ticket, back to Home.
States: confirmed, partly waitlisted (explained in plain words), booking failed -> money refund note.

## S8b My tickets
Contains: tabs Upcoming / Past / Cancelled; ticket cards (route, date, status); tap -> ticket detail (S8).
Voice: "mera ticket dikhao", "agla ticket".
States: empty ("अभी कोई टिकट नहीं. बोलकर बुक कीजिए").

## S10 Cancel ticket (confirmed in MVP)
Contains: ticket summary; which passengers to cancel (all by default); refund breakdown in plain words (cancellation charge, refund amount, when money returns, mock rules); read-aloud explanation; Confirm cancel / Keep ticket.
Actions: voice "cancel kardo" or button; explicit confirm.
States: cancelled (shows refund amount and timeline), error with retry.
Note: if short on time on Day 2, reduce to a voice explainer + mock cancel button.

## S9 Settings
Contains: language; voice speed; voice replies on/off; text size; saved passengers (list/edit/delete); help and feedback ("kisi se poochho" share); privacy note + "delete my data".

## Global components and states
- Explainer sheet (RAC, waitlist, Tatkal, PNR, class names) reachable from S3-S8.
- Loading (skeleton + spoken "ek minute").
- No network (banner, retry), session expired (re-login before payment only).
- Voice failure ladder: retry -> type instead -> simplified form.
- Station ambiguity chooser (2-4 options).
- Confirmation toasts for edits made by voice.

## Out of MVP screens (roadmap): Tatkal timer, return/multi-city, bus, flights, real IRCTC login, wallet, offers.

## Open items for these screens
- Devanagari vs Hinglish UI text.
- Convenience fee (business model not confirmed).
- OTP auto-read vs manual (ASSUMED).
- "Upcoming journey strip" and "recent routes" on Home (ASSUMED).
