# Startup Buildathon India 2026: working notes

Owner: Pratham. Last updated: 2026-11-08 (evening).
Rule for this file: only record (a) things the user confirmed, (b) researched facts with a source, (c) clearly labelled open items. No guesses presented as facts.

## 1. Logistics (researched)
- Apply and submit idea by **13 Nov 2026**. Submission fields: Problem Statement, Proposed Solution, Solution Architecture, Google AI Tools (AI Studio / Antigravity / Agent Skills), Google AI Models, Pitch Deck (PDF, max 5 MB, must follow the template, scored by an AI evaluation system).
- **Solo vs team must be decided BEFORE submitting.** Switching later deletes the submission.
- City Buildathon 20-21 Nov (10 cities, 2 days to build, bring own laptop). Regional showcases: Gurugram 23 Nov, Mumbai 25 Nov, Hyderabad 27 Nov. Grand finale 2 Dec, Google Bengaluru. Top 10 teams get USD 10,000 each (pool USD 100,000).
- Listed judging criterion seen: "Use of Google AI". Full rubric not seen.
- Deck template slides (6): Cover (Team Name, Team Size, Problem Statement) / Problem Statement / Proposed Solution / Solution Architecture / Google AI Tools / Google AI Models.

## 2. Decisions
### Confirmed by user
- Product = a normal booking app with full booking UI, but the lead USP is a voice agent that does the booking ("agent-focused via voice"). Very UI/UX-friendly, no sense of complication.
- Mode focus split: **Train 60%, Bus 20%, Flights 10%** (flights = first-time/confused flyers). The remaining 10% is not specified (OPEN).
- Mobile app, regional languages + English.
- Language understanding must go beyond translation: dialects, code-switching, deeper query understanding. User intends to solve dialect and station-name problems.
- Hack stack = Google models. Fallback if no Google grants: Sarvam (user also mentioned Wispr; unclear it is a build-on API).
- Advice (waitlist, RAC, Tatkal, cancellation) via RAG / knowledge base. (My suggestion: curated rules + function calls beat a graph for a 2-day build. Not confirmed.)
- Supply plan: partner with IRCTC via APIs or whatever route lets the app book on users' behalf.
- **Family-approval feature REMOVED** (user rejected it). Do not bring it back.
- Deck is built step by step with the user. No drafting alone.

- (2026-11-09) Demo languages: **Hindi + Marathi** (both supported by Gemini Live: hi-IN, mr-IN).
- (2026-11-09) **Solo** entry. Pick "solo" when submitting.
- (2026-11-09) Flights = future scope (the remaining ~10%). Train is THE pitch; bus is phase 2.
- (2026-11-09) User test: his mother tried IRCTC AskDISHA. Failure was mainly capture + interpretation of her speech (plus the IRCTC site/app being too complicated). User's estimate: ~75% of the problem is capture/interpretation (ANECDOTE from one user, not data; do not state 75% in the deck).
- (2026-11-09) Approach: Wispr-Flow-like robust capture and cleanup of speech first; understanding and booking processing can run async afterwards.

### Still open
1. How the deck describes the IRCTC route (proposal: authorised-partner roadmap; demo on mock inventory)
2. Demo data source for train availability (proposal: "authorised PSP / B2C partner integration"; hack demo runs on mock inventory)

## 3. Working idea (draft, not final)
A voice-first travel booking app for tier 2/3 users who are not comfortable with English or complex booking apps. The user speaks in their own language and dialect (mixing languages is fine); an AI agent understands the request in depth, finds options, explains rules and fares in plain words, and completes the booking. A clean tap UI is also available. Train first, then bus, then flights.
Differentiators to prove: (a) deep dialect and code-mixed understanding in languages beyond Hindi/Hinglish/Gujarati, (b) a voice flow that works with eyes closed, (c) plain-language explanations, (d) a very simple UI.
Weak claim to avoid: "others only have assistants, not voice". IRCTC and ixigo both ship voice.

## 4. Research
### Train
- 65.08 crore reserved tickets Jun 2025-Jun 2026; 57.90 crore (89%) online. Counter = about 7.2 crore/yr (computed). PIB doc.
- IRCTC AskDISHA 2.0: voice + chat booking, OTP login, English/Hindi/Hinglish/Gujarati (reported). Bhashini-CRIS MoU (Jun 2025) targets 22 languages. An older article claimed 10 languages via Bhashini; conflicting, verify.
- ixigo Next (May 2026): voice-native assistant Tara, English/Hindi/Hinglish. ConfirmTkt AI Seat Finder: Hindi/English. No usage data published.
- Aadhaar rules: Tatkal online needs Aadhaar auth (from 1 Jul 2025); general reserved first 15 min needs Aadhaar auth (from 1 Oct 2025); agents barred first 30 min Tatkal, 10 min general.
- Tatkal pain: LocalCircles survey, 7 in 10 struggle online, many think an agent is needed.
- IRCTC fee: Rs 15 (non-AC) / Rs 30 (AC) + GST; UPI Rs 10 / Rs 20. Agent fees: NOT found.
- Agent share of tickets: ~27% per a 2019 official statement. Old figure.

### Bus
- 67% of online bus bookings come from tier 2/3 (redBus, Mar 2024).
- Private intercity: 147.19M passenger journeys Oct 2025-Mar 2026, +24% YoY; 6,858 active private operators (redBus BusTrack).
- redBus about 70% share of online bus ticketing; AbhiBus about 14%.
- redBus UI already in Hindi, Tamil, Telugu, Kannada, Marathi; CEO says it will experiment with voice.
- Non-AC / intra-city bus ticketing still mostly offline (IAMAI Travel Tech 2.0).

### Flights
- Domestic air passengers FY26: 1,677.4 lakh, +1.4% YoY (ICRA).
- UDAN airports = only 2-3% of domestic passenger traffic (Crisil).
- About 10% of Indians fly (Outlook Business quote).

### Supply partnerships (researched 2026-11-08; mostly vendor pages, terms UNVERIFIED)
- Rail: only IRCTC-registered PSPs/RSPs can sell e-tickets. Delhi HC (2019, RailYatri) said an integration fee and annual maintenance fee to IRCTC are a prerequisite. RailYatri was licensed afterwards. PSP/B2C rail onboarding terms and cost: NOT found.
- An older Inc42 report: IRCTC moved OTAs from a flat Rs 25 lakh fee to Rs 12 per ticket. Date unclear; verify before using.
- IRCTC Affiliate Partner Programme EOI (Jul-Dec 2024): Indian-registered tech company, Rs 25,000 + GST per integration. Unclear whether it covers rail tickets; likely other products. Verify.
- Logging in as the user via scripts: IRCTC uses CAPTCHA at registration, login and booking, and actively fights bots. Treat login-automation as high risk; do NOT build the pitch on it.
- Bus: redBus API access is via its partner programme (vendor claim); aggregators such as eTravelSmart advertise 3,000+ operators and 80,000+ routes via API. Terms unverified.
- Flights: IATA-accredited agents connect to GDS directly; non-IATA players go through third-party/B2B aggregators (e.g., TBO). Terms unverified.

### Tech (Google)
- Gemini Live API languages include hi-IN, mr-IN, ta-IN, te-IN, bn-BD, en-IN. Google announced Gemini Live for Gujarati, Malayalam, Kannada, Urdu too.
- Chirp 3 docs snippet confirmed only Hindi among Indian languages; verify others.
- Base models do not solve station names; needs station list + grounding/fuzzy matching.
- Train availability data source for the demo: OPEN QUESTION.

## 5. Scope (updated after user input)
IN: voice agent that understands dialect/code-mixed requests, finds and explains options, books; regular tap UI for booking; train as the hero (60%), bus (20%), flights (10%).
For the 2-day build: train end-to-end on mock/sandbox inventory; bus and flights as the same voice engine on new supply adapters (roadmap or thin demo).
OUT: family approval (removed), payment gateway build, scripted login to IRCTC, Tatkal speed-sniping.

## 6. Assumptions to validate
- A1 Target user has an Android phone with UPI.
- A2 (removed with family approval)
- A3 Users will speak to an app and trust it with travel details.
- A4 An IRCTC PSP/B2C partnership route can actually be obtained (UNVERIFIED).
- A5 Usable train and availability data can be obtained for the demo.
- A6 Base speech models plus grounding give good enough accuracy on dialects and station names (to be measured).

## 7. Limitations (state honestly in deck)
- Ticket issuing depends on becoming an IRCTC-licensed partner; scripted login is not a safe route.
- Aadhaar/OTP rules still require the user to complete a step on their own phone.
- ASR accuracy on dialects, noise, station names: measure it, do not assert it.
- Live availability data access unresolved.
- Language coverage limited to what Google models support.
- Voice data privacy: needs a consent and retention policy (not researched).

## 8. Next actions
- Get answers to the open questions in section 2.
- Build a small test set of real code-mixed utterances (include the user's relatives) and measure intent and station accuracy. This becomes proof for the deck.
- Test AskDISHA and Tara in the user's mother's language; log failures.
- Then draft in order: Problem, Solution, Architecture, Google tools/models, Cover.

## 9. Key sources
- hack2skill.com/event/startupbuildathon2026 ; startupbuildathon.com
- static.pib.gov.in (PIB, Aug 2026 doc on PRS)
- businesstoday.in AskDISHA 2.0 article (May 2025)
- skift.com/2026/05/24/india-is-where-the-voice-first-travel-app-gets-built/
- lokmattimes.com 67% bus bookings from tier 2/3 (Mar 2024)
- autocarpro.in redBus BusTrack, 21 May 2026
- bwretailworld.com redBus CEO interview (languages, voice)
- crisil UDAN 2.0 note (Apr 2026); outlookbusiness.com ICRA FY26
- docs.cloud.google.com Gemini Live API language list
- medianama.com 2019 RailYatri licence article; inc42.com IRCTC OTA pricing article
- irctc.com Affiliate EOI doc (Jul-Dec 2024)
- up17.in, etravelsmart blog (bus APIs); travelportalsolution.com (flight APIs, IATA vs non-IATA)

## 10. Slide copy (CONFIRMED by user)
- Cover/problem one-liner (2026-11-09): "Many people in tier 2/3 India understand everything when spoken to, yet can't book a train ticket alone, because every app makes them read and tap through screens instead of just saying what they want."
- Next: Problem Statement slide body, then Proposed Solution, Architecture, Google tools, Google models.
- Slide 2 (Problem) CONFIRMED structure: headline "Booking a train ticket shouldn't need you to read English."; left = mom+son illustration w/ Hindi speech bubble; right = 2 problems (screens, language) + bridge line "What she actually does: she talks. We should let her." Dropped claims: "voice missing till date", "95% English/Hindi".
- Now on slide 3 (Proposed Solution).
- Slide 3 (Solution) CONFIRMED: headline "Just say it. We'll book it."; 3 points (understands how she speaks / explains in plain words / books with her say-so, OTP on own phone); strip Train(demo)->Bus->Flights; footer "normal booking app too, every step works by tap". Illustration: mother says "Duronto Mumbai book kar do." AI replies "Haan ji! Aapka naam, umar aur number bataiye." (Hinglish, no Devanagari).
- Now on slide 4 (Solution Architecture).
- Slide 4 (Architecture) CONFIRMED blocks: app -> Gemini Live+Gemini understanding -> MCP tools (Station Match phonetic algo returning candidates for user to confirm; date resolver; rules RAG) -> booking adapter (mock demo; IRCTC partner = dashed roadmap) -> Google Pay (UPI) + confirmation; OTP on user's phone. User said "irctc -> confirmed" (ambiguous: kept dashed unless he has agreement). Google Pay netbanking/cards claim UNVERIFIED; slide says UPI only.
- Now on slide 5 (Google AI Tools).
- Slide 5 (Tools) CONFIRMED: AI Studio, Antigravity, Agent Skills all used/planned.
- Models inputs (2026-11-09): voice = Gemini Live API only (native audio). Gemini reasoning: extract route/date/class/passengers; call MCP tools; explain rules plainly; ask follow-ups; use saved user info (passengers, past tickets). RAG = Vertex AI Search. Exact Gemini model version: TBD (check AI Studio).
- Now on slide 6 (Google AI Models).
- Model names (checked 2026-11-09 on Google docs): Live voice = gemini-3.8-live (GA, recommended; hi-IN, mr-IN supported); optional gemini-3.8-live-extended-thinking. Text/reasoning/tool calling = gemini-3.8-flash (current Flash; replaces 3.5/3.6/3.7 Flash). Gemini 3.1 Pro (gemini-3.1-pro-preview) = Pro tier. Older gemini-live-2.5-flash-native-audio retires 13 Dec 2026: avoid. RAG: Gemini API File Search (managed, in Gemini API) suggested instead of Vertex AI Search; Vertex AI is now "Gemini Enterprise Agent Platform (formerly Vertex AI)". "Gemini 4 Argon" appears only on aggregator sites: UNVERIFIED, don't use.
