# Kehdo: MVP design doc (living document)

Owner: Pratham (solo). Created 2026-11-19. Read this file first in every session, update it after every decision.
Rule: record only (a) decisions the user confirmed, (b) researched facts with a source, (c) clearly labelled PROPOSED items and open questions.
Companion file: buildathon-notes.md (research, deck copy, form answers). This file covers the BUILD.

## 0. Context
- Product: Kehdo, a voice-first travel booking app (train first) for tier 2/3 India. Normal tap UI also works for every step.
- Status: shortlisted for the city build (20-21 Nov 2026, 2 days). Regional showcases 23 Nov Gurugram / 25 Nov Mumbai / 27 Nov Hyderabad; finale 2 Dec Bengaluru (dates from event page, verify against shortlisting email).
- Demo languages: Hindi + Marathi. Solo.
- Demo sentence: "Duronto Mumbai book kar do" -> AI: "Haan ji! Aapka naam, umar aur number bataiye."

## 1. Confirmed decisions (carried over)
- Voice-first agent app + full tap UI. Train hero; bus and flights later. No family-approval feature (do not re-propose).
- Google stack: Gemini Live (`gemini-3.8-live`, hi-IN + mr-IN supported) for voice; `gemini-3.8-flash` for reasoning + tool calls; RAG via Gemini API File Search (user earlier said Vertex AI Search; switched after naming check, user did not object); AI Studio + Antigravity + Agent Skills as tools. Model names checked on Google docs 2026-11-09.
- Station matching = our own phonetic algorithm exposed as an MCP tool; AI shows a few candidates and asks the user to confirm.
- Payment = Google Pay (UPI). Cards/netbanking via Google Pay is UNVERIFIED.
- Booking = mock inventory for the build; IRCTC authorised-partner route = roadmap (dashed on slides).
- OTP / Aadhaar step is done by the user on their own phone.
- Saved passengers / past ticket info may be used by the app.
- Privacy line to keep: saved details stay with the user.

## 2. The big problem, broken into modules (work one at a time)
| # | Module | Question it answers | Status |
|---|--------|---------------------|--------|
| M1 | UI functional scope | What screens, flows and voice/tap behaviours does the MVP have? | MOSTLY CONFIRMED (section 3); only platform choice open |
| M2 | App backend architecture | Services, data model, APIs, state, auth, mock supplier adapter | DRAFTED 2026-11-19 (kehdo-architecture-m2.md), awaiting user decisions |
| M3 | Core voice engine | Live session, turn-taking, tool calling, state machine of a booking | NOT STARTED |
| M4 | RAG engine | Rules knowledge base, retrieval, plain-language answers, grounding | NOT STARTED |
| M5 | Dialect / language handling | Code-mixing, dialects, station names, relative dates, accuracy eval | NOT STARTED |
| M6 | Scale | What breaks at tier 2/3 India scale, and what we do about it | NOT STARTED (after M2-M5) |
Order of work: M1 -> M2 -> M3+M4 together -> M5 -> M6. Do not solve everything at once.

## 3. M1: UI functional scope (confirmed items marked; rest PROPOSED)
### 3.1 Principles
1. Voice is the default entry, but EVERY voice action has a tap equivalent and vice versa.
2. One question at a time. The AI never dumps a form.
3. Always show what was heard (transcript in her language) and the booking details as tappable chips she can fix.
4. Anything that spends money or is irreversible needs an explicit confirm (voice "haan" or one big button).
5. Native script UI (Devanagari for Hindi and Marathi), minimal English, large text and touch targets.
6. Every error has a human recovery: "dobara bolo" / "type karo" / "kisi se poochho" never a dead end.
7. Any unknown term (RAC, waitlist, Tatkal) can be explained on tap or by asking.

### 3.2 Screens (MVP)
- S0 Language pick: first launch only; Hindi / Marathi, big buttons, spoken prompt.
- S1 Home: big mic in the centre; below it a compact manual search (From, To, Date) and "My tickets".
- S2 Voice conversation: orb, live transcript, a "booking card" that fills in as she speaks (From, To, Date, Class, Passengers); each chip editable by tap. Station ambiguity shown as 2-4 big option buttons, also spoken.
- S3 Train results: simple cards, plain-language availability ("seat milne ki sambhavna kam hai"), pick by tap or "pehli wali".
- S4 Train/class detail: fare, availability in plain words, "samjhao" button for terms.
- S5 Passengers: saved passengers first; add new by voice or form.
- S6 Review and confirm: summary read aloud, confirm by voice or big button.
- S7 Payment: Google Pay UPI (test mode or mocked in the build).
- S8 Ticket confirmation + My tickets (mock PNR).
- S10 Cancel ticket: My tickets -> pick ticket -> say "cancel kardo" -> AI explains refund in plain words (mock rules) -> explicit confirm -> cancelled state.
- S9 Settings: language, voice speed, text size, saved passengers.
- Global: "samjhao" help, "type instead" fallback, retry on any voice failure.

### 3.3 In / Out for the 2-day MVP
- IN: Hindi + Marathi; one-way reserved train booking; voice and tap search; station confirm; passengers; review; mock payment; ticket view; rules explain ("RAC kya hota hai?").
- IN (user confirmed 2026-11-19): cancellation + refund explanation. Added screen S10 below. Risk: costs Day 2 time; cut to a voice-only explainer + mock cancel if behind.
- STRETCH: saved passengers persisted; code-mixed accuracy numbers.
- OUT (roadmap): Tatkal, return/multi-city, live IRCTC, real payments, bus, flights, accounts beyond phone login.

### 3.4 Confirmed UI decisions (2026-11-19)
- Mic = tap to talk, auto-stops on end of speech (VAD). Not always-listening.
- Home = big mic in the centre, small manual search (From/To/Date) below, My tickets.
- Login / phone OTP happens just before payment, not at app start.
- Cancellation + refund explanation is IN the MVP.
### 3.5 Still open
- Platform: mobile-first PWA (recommended for 2 days) vs native Expo. Not answered yet.

## 4. Decision log
- 2026-11-19: User confirmed mic=tap-to-talk, home=mic centre + small form, login before payment, cancellation in MVP.
- 2026-11-19: Plan = decompose into M1-M6, solve one at a time. Scope for the 2-day build = one flawless demo path on mock inventory.
- 2026-11-19: Proposed build platform = mobile-first PWA demoed on a phone (user has not confirmed).

## 5. Open items (global)
- Shortlisting email not yet seen (venue, judging criteria, deliverables). Ask user to paste.
- Station list source + licence.
- Mock train data: schema, source.
- Test set of 20-30 Hindi/Marathi utterances.
- Live API quota/free-tier limits for 2 days of testing.

## 6. Design round 1 (2026-11-19): 3 screens on a design canvas
- Artifact: https://claude.ai/artifact/8F65tgwc7p1HPkP1MCEK28 (source in /home/claude/kehdo-canvas/project/: Main.dc.html = S0 language, Home.dc.html = S1, Voice.dc.html = S2).
- User request: S0 must show MORE languages as chips (beyond Hindi/Marathi) to show we cover non-typical languages. Done: 12 chips (Gujarati, Bengali, Tamil, Telugu, Kannada, Malayalam, Punjabi, Odia, Assamese, Urdu, Bhojpuri, Konkani). Only Hindi/Marathi are live in the MVP; other chips show "coming soon" and disable Continue (honest state).
- Look: ground #F7F4EE, ink #1A1D1F, muted #5B6166, brand teal #0E6B63, one accent marigold #F2A33A (mic only), font Mukta, native-script UI (Devanagari). 390x844.
- Animations: staggered rise-in; chips pop in; mic ripples + breathing; rotating example phrases on Home; voice screen types the utterance, AI reply, station options pop in, booking card chips fill; listening waveform in mic. All respect prefers-reduced-motion.
- Status: awaiting user approve/reject. Not screenshot-tested, no axe run yet.

- 2026-11-19: Full screen details, visual direction (Google colours, softer orb) and the Gemini prompt are saved in kehdo-ui-screens.md. User will generate round-2 screens in Gemini. Next module: M2 backend architecture.
- 2026-11-19: Full screen content specs (what each screen contains) saved in kehdo-screen-specs.md; user said not to wait for UI approval. M1 content = done pending his read.

- 2026-11-19: M2 architecture drafted in kehdo-architecture-m2.md: PWA -> Cloud Run gateway+agent (ADK Live toolkit) -> gemini-3.8-live / gemini-3.8-flash; server-owned booking state; tools + supplier/payment adapters (mock in build); Firestore + File Search. Decisions pending: gateway proxy vs client-to-server, ADK vs raw SDK, Firestore, mock supplier/OTP/payment. Finding: Google Pay API for India supports UPI and CARD (not only UPI) but needs a merchant VPA and onboarding, so real payment is roadmap.

- 2026-11-19 14:00: M2 v2 high-level overview added to kehdo-architecture-m2.md (two zones: AI vs deterministic; Search/Booking/Knowledge MCP services; Postgres + Firestore; station graph in memory, Spanner Graph later; UI response envelope). Facts: gemini-3.8-live = 97 languages, no structured output, no File Search. Low-level per service next.
