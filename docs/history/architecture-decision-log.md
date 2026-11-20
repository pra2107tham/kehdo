# Kehdo: M2 backend architecture (PROPOSED, awaiting user confirmation)

Created 2026-11-19. Scope: 2-day MVP (20-21 Nov), train, Hindi + Marathi, mock inventory. Voice engine details = M3, RAG details = M4, dialects = M5, scale = M6.
Sources checked 2026-11-19 (Google docs): Live API is a stateful WebSocket API with tool use, VAD, session resumption, context window compression and ephemeral tokens (ai.google.dev, adk.dev); ephemeral tokens are for client-to-server and work only with Live API; ADK has a Gemini Live API Toolkit (FastAPI demo, LiveRequestQueue/Runner/Agent); Gemini API File Search = managed RAG; Google Pay API for India supports UPI and CARD but needs a merchant VPA and onboarding by Google Pay business team.

## 1. Design principles
1. Server owns the booking state. The model never "remembers" a booking; it calls tools that read/write a session object. The UI renders from that state.
2. The model drives the UI through tool calls that emit structured events (update booking card, show station options, show results). No parsing of speech into UI.
3. Money and cancellation steps can ONLY be triggered by an explicit UI/voice confirmation event handled by the server, never by the model alone.
4. Supplier behind an interface: MockSupplier now, IRCTC-partner supplier later. Same for payments: MockPayment now, Google Pay API later.
5. Everything per turn is logged (transcript, tool calls, latency) so we can measure accuracy (M5).

## 2. Components
- Client: mobile-first PWA (React). Mic capture 16 kHz PCM, playback 24 kHz, UI state from server events, one WebSocket to the gateway.
- Gateway + Agent service (Cloud Run, Python/FastAPI): authenticates, opens the Live session (gemini-3.8-live), streams audio both ways, runs tool calls, pushes UI events to the client, holds the booking session state. Built with ADK Live toolkit (recommended) or raw google-genai SDK.
- Reasoning model: gemini-3.8-flash for non-voice work (e.g. structured extraction, rule explanations).
- Tools (in-process modules in the MVP; MCP wrapper later): station_match, resolve_date, search_trains, get_availability, explain_rule (File Search RAG), save_passenger, create_booking (needs confirm token), cancel_booking (needs confirm token), list_tickets.
- Supplier adapter: interface TrainSupplier {search, availability, book, cancel, getTicket}; MockSupplier (JSON dataset + simple seat logic); IrctcPartnerSupplier = roadmap.
- Payment adapter: interface Payment {createOrder, verify}; MockPayment for the build; Google Pay API for India (UPI/CARD, needs merchant VPA + onboarding) = roadmap.
- Data: Firestore (users, passengers, bookings, tickets, sessions); Cloud Storage (rules documents) -> File Search store; Secret Manager; Cloud Logging.
- Auth: phone OTP just before payment. Build = mock OTP. Real = Firebase Auth phone sign-in (UNVERIFIED, check).

## 3. Booking state machine (server-owned)
COLLECTING (from, to, date, optional train/class) -> RESULTS -> CLASS_SELECTED -> PASSENGERS -> REVIEW (explicit confirm) -> LOGIN -> PAYMENT -> TICKETED.
Cancel flow: TICKETED -> CANCEL_PREVIEW (refund explained) -> CANCEL_CONFIRM (explicit) -> CANCELLED.
Rules: backward moves allowed ("badlo"); any state can be re-entered by tap or voice; payment/cancel transitions require a confirm event from the UI.

## 4. Data model (Firestore, sketch)
- users: id, phone, language, createdAt, settings (voiceSpeed, textSize)
- passengers: id, userId, name, age, gender, berthPref
- sessions: id, userId?, language, state, bookingDraft {from, to, date, trainId, classCode, passengerIds[]}, lastToolCalls, createdAt
- bookings: id, userId, trainNo, trainName, from, to, date, classCode, passengers[{name, age, gender, status, seat?}], fare, convenienceFee?, total, pnr(mock), status
- payments: id, bookingId, amount, provider (mock/gpay), status
- cancellations: id, bookingId, refundAmount, rulesApplied, status
- turn_logs: sessionId, ts, transcriptIn, transcriptOut, toolCalls[], latencyMs (for M5 accuracy evaluation)
- stations (static dataset): code, name, aliases (hi/mr/en), phonetic keys

## 5. Realtime flow (one turn)
1. Client streams mic audio over WebSocket to Gateway.
2. Gateway forwards to Live session (VAD detects end of speech).
3. Model hears "Duronto Mumbai book kar do" -> calls station_match("Mumbai") -> gets candidates -> calls ui.show_station_options(...) and speaks the question.
4. Client renders options; she taps or says one -> back to step 2 (tap = a structured event sent to Gateway).
5. When enough details: search_trains -> ui.show_results.
6. REVIEW: client sends confirm event -> server issues confirm token -> create_booking -> login/payment steps -> TICKETED.

## 6. Hosting
- One Cloud Run service for Gateway+Agent (WebSocket, session timeout raised, min instances 1 for the demo to avoid cold starts; settings to verify in current Cloud Run docs). Static PWA from Cloud Run or Firebase Hosting. Secrets in Secret Manager.
- Live API keys never on the device. Option B (not chosen): client-to-server with ephemeral tokens for lower latency; tools would then run in the client.

## 7. What to build in the 2 days vs not
BUILD (priority order): 1) Gateway + Live session + audio loop in Hindi; 2) station_match + station dataset; 3) booking state + UI events + mock supplier; 4) PWA screens S0-S8 with the booking card; 5) rules RAG via File Search; 6) cancellation (stretch-confirmed); 7) turn logging + accuracy test script.
MOCK: supplier, OTP, payment.
ROADMAP (not built): IRCTC partner API, real Google Pay, bus/flights adapters, accounts beyond phone login.

## 8. Google tools map
- Google AI Studio: prototype prompts/tool declarations; get API key.
- Antigravity: build the code.
- ADK (Agent Development Kit) Gemini Live toolkit: agent/session plumbing (RECOMMENDED).
- Gemini Live API `gemini-3.8-live`: voice.
- Gemini API `gemini-3.8-flash`: reasoning.
- Gemini API File Search: RAG.
- Cloud Run, Firestore, Secret Manager, Cloud Logging: hosting/data.
- Google Pay API for India: roadmap payment (UPI + CARD; netbanking not seen in docs).
- "Agent Skills" (named in the form): not verified what it maps to here; present station_match/date/rules/booking as the agent's skills/tools.

## 9. Decisions needed from the user
1. Gateway proxy (recommended) vs client-to-server with ephemeral tokens.
2. ADK (recommended) vs raw google-genai SDK.
3. Firestore (recommended) vs another DB.
4. Confirm: mock supplier + mock OTP + mock payment in the build.

## 10. Risks
- Live session limits and cold starts on Cloud Run; use session resumption + context compression and warm instance.
- Quota/free-tier limits on Live API for 2 days of testing (unchecked).
- Hindi/Marathi quality on gemini-3.8-live is untested; M5 test set will measure it.
- Google Pay real integration needs onboarding; cannot be done in 2 days.

---
# M2 v2 — high-level overview (19 Nov 2026, after user's architecture brief)
Status: PROPOSED, high level only. Low-level (per service) comes next, one service at a time.

## Core idea: two zones
- AI zone (non-deterministic): Voice gateway + ADK agent + Gemini 3.8 Live (+ 3.8 Flash). Hears, decides which tool, speaks, picks UI.
- Deterministic zone: Search, Booking, Knowledge services. Same input -> same output. Stations, fares, state machine, money, tickets.
- Boundary = tool contract: typed MCP calls in, structured UI events out. Model proposes, deterministic layer disposes. Money/cancel only with confirm token.
- MCP is a thin facade. Domain logic lives in plain services (REST/gRPC) so the tap UI and the voice agent call the SAME code.

## Services (services-based, not full micro)
1. Voice gateway + agent (Cloud Run, WebSocket, min instances 1, session affinity best-effort, timeout up to 60 min -> client must auto-reconnect/resume). ADK in-process.
2. Search service (MCP): station resolve (phonetic + alias), station graph, city-cluster fan-out (Mumbai -> all Mumbai stations x all Tirupati stations), train search, availability, fare.
3. Booking service (MCP): passengers, booking state machine, login gate, payment, cancel, list tickets, PNR status, coach position.
4. Knowledge service (MCP): rules RAG (refund, Tatkal, ID) via Gemini File Search, called as a tool (3.8 Live does not support File Search itself).
5. Later split: payment webhook handler (Cloud Run function), notifications.
Compute: Cloud Run for all (EC2 equivalent = Compute Engine, only if IRCTC partner needs a fixed IP; unverified, check with partner; static egress via Cloud NAT). GKE not needed.

## Data
- Postgres (Cloud SQL): users, passengers, bookings, payments, cancellations, stations, aliases, station_edges. Transactional/money -> SQL.
- Firestore: live sessions, UI state, per-turn logs. High-write, flexible -> NoSQL.
- Station graph: tables in Postgres, loaded as in-memory graph at start (small, deterministic). Scale path: Spanner Graph (GQL, maps tables to property graph, GraphRAG support).
- Cloud Storage + File Search store: rule documents.
- Station resolution is graph + phonetic lookup, NOT LLM-RAG. RAG is only for rule documents.

## UI response envelope (every tool returns)
{ data, say_hint, ui: {component, props}, next_actions[] }
Live API has no structured output, so UI payloads ride on tool results, never on model text. Model speaks a short summary; gateway forwards ui to the client.

## Verified facts (19 Nov)
- gemini-3.8-live: 97 languages, auto-detect + mid-conversation switch (Google blog). Function calling + async function calling supported. Structured outputs, File Search, caching NOT supported.
- Google exec at TechSparks 2026: Gemini Live supports 25+ Indian languages and dialects (YourStory). Exact Indian code list not yet extracted from docs (page truncated) -> do in M5.
- ADK: open source (Py/TS/Go/Java), McpToolset (client) + to_mcp_server, deploy to Agent Runtime (ex Vertex AI Agent Engine), Cloud Run or GKE. Not verified: Agent Runtime handling live audio streams -> use Cloud Run.
- Cloud Run WebSockets: max 60 min timeout, session affinity best-effort.
- New GCP customers: $300 free credits (STT docs page).

## Language scaling
Language lives only at the edge: voice model, UI strings, station alias table, test set. Deterministic layer uses station/train IDs, never names. Adding a language = aliases + strings + test utterances.

## Open decisions
D1 Postgres+Firestore split (recommended) vs one store. D2 merge gateway+agent (recommended) vs separate. D3 in-memory graph now, Spanner Graph later (recommended).

---
# M2 v3 — decisions after user's follow-up (19 Nov 2026, 15:12)
- D4 No separate router/decision model. Function calling inside gemini-3.8-live IS the "tool or no tool" decision. Second model only inside explain_rule tool (Flash + File Search, since 3.8 Live has no File Search). Cascade (STT -> text LLM -> TTS) = fallback per language only if M5 tests show Live is weak.
- D5 Coarse tools: search_trains(from_text, to_text, date, filters) does resolve origin cluster, resolve destination cluster, fan-out supplier search over station pairs, deterministic ranking. LLM passes raw spoken place names, gets top N + confirmation info. resolve_place only for ambiguity.
- D6 Station index: ~7,300-7,400 stations (IR stats). Postgres = source of truth; Search service loads alias->station (exact+phonetic), station->city cluster, city->stations+nearby into memory at start. Read-only, rebuildable, versioned refresh. No Redis. Each Cloud Run instance has own copy.
- D7 No translator service in voice path. English = internal contract (field names, enums, IDs, rule docs), not an internal language. Raw transcript place names go to phonetic matcher untranslated. Static UI strings = reviewed i18n files. Dynamic on-screen text = Flash writes it directly in user's language. Refund amounts = deterministic calculator; RAG only explains. Translator/cascade only for a language where Live is weak (decide in M5).
- D8 Stateless agents: instances hold only rebuildable state. Booking draft + screen state in DB keyed by session_id. Live session resumable via handle (Gemini API docs: 2 hr; Agent Platform docs: ~10 min -> design for 10 min). Connection lifetime ~10 min, GoAway message before end, context compression extends session. On reconnect: any instance loads draft, resumes with handle, or starts fresh Live session and injects short state summary. ADK SessionService options: InMemory (dev), DatabaseSessionService (Postgres, shared across instances), Vertex AI managed sessions, Firestore (reported in Python SDK, verify). Cloud Run recommended; Agent Runtime live-audio support unverified.
- Test to run in build: kill an instance mid-booking, session resumes.

- D9 RAG with Live model: Live never retrieves. explain_rule(question_original, question_en) -> Knowledge service runs Flash + File Search (default embeddings gemini-embedding-001, 100+ languages, cross-lingual) -> returns {answer_en, sources[], found}. Live narrates in user's language, told not to add facts; screen shows rule card + source. found=false -> "not sure", point to official source. Amounts come from deterministic refund calculator, never from docs. Docs curated, tagged by topic + effective date (metadata filters). M4: 30-50 Hindi/Marathi/English test questions with expected source; Marathi->English retrieval untested. Fallback: pgvector on Postgres behind same tool contract.

- D10 Tool selection (19 Nov 15:34): model picks tools from declarations (name, description with use-when / never-for, params). Station lookup is NOT a model-facing tool: search_trains(from_text, to_text, date) resolves both clusters + fans out + ranks inside; ambiguous name -> returns {status:ambiguous, candidates} and model asks user, then re-calls with chosen code. Model-facing tools (~8): search_trains, check_availability, save_passengers, create_booking, explain_rule, list_tickets, ticket_status, cancel_booking.
  Multiple tools at once: Live tool_call can carry a list of function calls; gateway runs them in parallel, replies with list of FunctionResponse matched by id. Live API does NOT auto-handle tool responses (gateway/ADK must). Set `behavior` explicitly per tool (docs disagree on default): search/rules NON_BLOCKING, money tools (create_booking, cancel_booking) BLOCKING. Scheduling for results: INTERRUPT / WHEN_IDLE / SILENT.
  Safety net: server state machine rejects out-of-state calls with structured error. tool_config restrict-by-state (ANY + allowed_function_names) exists for generateContent; Live API support unverified, do not depend on it.
  M3 eval: ~30 utterances per language -> expected tool + args.

---
# M2 v4 — AGENTIC LOOP (19 Nov 2026, 15:45) — SUPERSEDES D5 and D10
User correction: do NOT make search deterministic/coarse. Agent reasons and plans; tools stay small and dumb; less custom code.
- Agent loop (ADK LlmAgent, ReAct): reason -> call tool(s) -> read results -> reason again -> until goal (show options / ask preference / book). Context = session history + state; supports mid-flow changes (switch station, train, date).
- Fine-grained MCP tools (deterministic APIs, also used by tap UI): find_stations(query, lang?) -> candidates by city/nearby; search_trains(from_code, to_code, date); check_availability; get_fare; explain_rule; save_passengers; create_booking; list_tickets; ticket_status; cancel_booking.
- Agent decides: one station in Tirupati -> proceed; many in Mumbai -> ask or use all (default all if unsure); calls search_trains per pair (parallel); dedupes/merges by train_no+date; picks top options; asks preferences.
- Structured output fix: UI tools. show_options(items[], question, chips[]), show_form(fields), show_review(booking), show_ticket(pnr). Function-call args are schema-checked JSON, so the Live model (no structured output) can still drive the UI. Gateway forwards args to the app. Same trick works with any model.
- Model choice is config: start gemini-3.8-live (interleaved reasoning) as the single agent. If M3 eval shows weak planning: move the loop into a planner LlmAgent (gemini-3.8-flash / pro, BuiltInPlanner thinking) wrapped as AgentTool, called by the Live voice agent. Same tools, same UI tools, no rewrite. Use AgentTool, not sub_agents transfer (reported crash on bidi path).
- Kept guardrails (not routing): create_booking/cancel_booking need confirm token from a user tap/confirm; tools return errors on invalid state.
- Keep tool results compact (train_no, name, dep, arr, duration, classes, fare) to protect context.

---
# M2 v5 — framework, reasoning, skills, context (19 Nov 2026, 16:16)
- Model: gemini-3.8-live-extended-thinking from day 1, thinkingLevel low (raise to medium if eval needs). Constraints: only NON_BLOCKING async tools; turnComplete can arrive while reasoning continues -> client/gateway track interaction status. Money tools therefore also async -> confirm-token gate is mandatory.
- Framework: Google ADK (Python) — goal-driven ReAct loop (LlmAgent + run_live). Not Burr/LangGraph for MVP: explicit state graphs = the hard-coded flow we rejected, and no native Live audio path (as far as I know). Start from adk-python bidi-demo / Live toolkit sample + skills_agent sample.
- Skills (user's idea) = ADK SkillToolset: list_skills / load_skill / load_skill_resource, progressive disclosure. Skills: train-search, booking, cancel-refund, reply-format. Short system prompt: goal + "load the skill for the job". Rules/refund docs stay in knowledge (RAG) tool. Verify SkillToolset under run_live on day 1; fallback = plain function tool returning skill markdown.
- Last step every turn: reply-format skill -> exactly one UI reply call (text | single_choice | multi_choice | list), labels in user language, place names English, values = codes.
- Context: (1) Live API context window compression (sliding window) for the audio session; (2) ADK EventsCompactionConfig (interval or token-based LLM summaries); (3) hygiene: booking draft in session state not chat history, compact tool results, drop raw search lists once options shown. Interplay of ADK compaction with run_live = verify.
- Streaming: forward run_live events (tool calls, transcripts, spoken filler) to app as step chips.
- Renaming of tools/UI tools pending (user).
