# AGENTS.md — Kehdo

Read this first. It is the entry point for any coding agent (Claude Code, Antigravity, Codex, etc.) working on Kehdo.

## 1. What we are building
Kehdo is a voice-first train booking app for tier 2/3 India. Users speak Hindi, Marathi or a mix; an AI agent finds stations and trains, asks only what it must, shows tappable options and books after an explicit confirm. Every flow also works by tap, without voice.

Context: Google Startup Buildathon India 2026, city build 20–21 Nov 2026. Solo builder: Pratham. Target: one flawless demo path (Mumbai → Tirupati, Hindi + Marathi) on real station/timetable data with mocked booking and payment.

## 2. Read in this order
| # | File | What it gives you | Authority |
|---|---|---|---|
| 1 | `docs/01-architecture.md` | Full system: diagrams, services, tools, data model, language, guardrails, tech stack (§15), build order | **Source of truth** |
| 2 | `docs/02-agent-architecture.md` | Agent design detail: ReAct loop, skills, context, model availability | Source of truth for the agent |
| 3 | `docs/04-screen-specs.md` | What every screen contains (S0–S10) | Source of truth for UI content |
| 4 | `docs/05-ui-design.md` | Visual direction (Google colours, soft radii, voice orb, motion) | Source of truth for look |
| 5 | `docs/03-mvp-design.md` | Product scope, module plan M1–M6, confirmed decisions | Context |
| 6 | `docs/06-business.md` | Business model, ICP, scale | Context only, not for code |
| 7 | `docs/history/*` | Decision log and early notes | History. If it conflicts with 1–4, ignore it |

Conflict rule: newer and higher in this table wins. In particular, `history/architecture-decision-log.md` contains superseded ideas (coarse deterministic `search_trains` that resolves stations internally, a separate router model). Do NOT implement those. The agent reasons and orchestrates small tools.

## 3. Non-negotiables
1. The agent thinks; tools stay small and dumb. No hard-coded conversation flow or "press 1 for X" logic.
2. Goal in the system prompt; know-how in skills loaded on demand (ADK SkillToolset).
3. Screens come only from the `ui_reply` tool's arguments (schema-checked JSON). Types: `text`, `single_choice`, `multi_choice`, `list`. Labels in the user's language (place names in English), values are codes.
4. User's language in and out; English text and codes inside every tool call.
5. Money guard: `create_booking` and `cancel_booking` require a `confirm_token` that only the app can obtain from a real user tap/confirm. The model can never mint one.
6. Instances are stateless: booking draft and sessions in the database.
7. Every external provider sits behind an adapter (mock now, real later).
8. No family-approval feature. No real IRCTC, payment or OTP in the MVP.

## 4. Services (MVP = 2 backend services + 1 app)
| Service | Exposes | Used by |
|---|---|---|
| `mobile` (React Native, Expo) | — | User |
| `agent-gateway` (Python, FastAPI + Google ADK) | `WS /ws/voice` (audio in/out, step events, `ui_reply`) | App (voice mode) |
| `tools` (Python, FastAPI + FastMCP) | `/mcp` (MCP, Streamable HTTP) **and** `/api/*` (REST). Same handler functions behind both | Agent via MCP; app via REST for tap flows |

`tools` has three modules: `rail` (stations, trains, fare, status), `booking` (availability, booking, cancel, tickets, confirm token), `knowledge` (rules RAG via Gemini File Search). Split into separate services later without code changes.

Tap and voice share one backend: e.g. the train list screen calls `GET /api/trains?from=CSMT&to=TPTY&date=...` directly, while the agent calls the `search_trains` MCP tool, which runs the same function.

Confirm token flow: app shows Review → user taps Confirm → app calls `POST /api/bookings/{draft_id}/confirm` → booking service returns `confirm_token` → app sends it to the gateway as a user event → agent passes it to `create_booking`.

## 5. Stack (see `docs/01-architecture.md` §15)
- App: Expo (React Native) + TypeScript, Expo Router, dev build (not Expo Go). NativeWind, Reanimated, Zustand. Mic: `@siteed/expo-audio-studio` (16 kHz PCM). Playback: `react-native-audio-api` (24 kHz PCM, gapless).
- Backend: Python 3.12, `uv`, FastAPI, Google ADK, FastMCP, Pydantic v2, SQLAlchemy 2, Postgres (Docker locally; Cloud SQL if hosted), `rapidfuzz` + `indic-transliteration` for station matching.
- AI: Google AI Studio API key (`GOOGLE_API_KEY`, `GOOGLE_GENAI_USE_ENTERPRISE=FALSE`). Voice agent: **`gemini-3.8-live`** — measured 20 Nov, `gemini-3.8-live-extended-thinking` emits no tool calls under ADK 2.15 (see §6). RAG: `gemini-3.8-flash` + File Search.
- Hosting when needed: Cloud Run + Secret Manager.

## 6. Library facts verified on 20 Nov 2026 (sandbox install)
- `google-adk` 2.15.0: `Agent`, `LiveRequestQueue` (`send_realtime`, `send_content`, `close`), `Runner.run_live(user_id, session_id, live_request_queue, run_config)`, `RunConfig(streaming_mode=StreamingMode.BIDI, response_modalities, session_resumption, context_window_compression, input/output_audio_transcription, ...)`.
- ADK parses `interaction_status` (`IN_PROGRESS`, `REQUIRES_ACTION`, `IDLE`) on Live responses and exposes it on `Event` (also `input_transcription`, `output_transcription`, `live_session_resumption_update`, `go_away`, `get_function_calls()`). Treat a turn as done on `IDLE`, not only `turn_complete`.
- Skills: `SkillToolset(load_skills_from_dir(dir), discovery_mode=SkillDiscoveryMode.LAZY)` from `google.adk.tools.skill_toolset` + `google.adk.skills`. `skills` is the only positional arg; `skills_folder` is where ADK *copies* files inside an environment, not the source dir. `SkillToolset.get_tools()` is async.
- MCP client: `google.adk.tools.mcp_tool.McpToolset(connection_params=StreamableHTTPConnectionParams(url=...))`.
- Sessions: `google.adk.sessions.DatabaseSessionService`; compaction: `google.adk.apps.app.App(events_compaction_config=EventsCompactionConfig(compaction_interval, token_threshold, ...))`.
- `google.genai.types.Behavior`: `BLOCKING`, `NON_BLOCKING`. Extended thinking supports only NON_BLOCKING tools.
- `fastmcp` 4.2.3: `FastMCP(...).http_app(path="/mcp")` returns a Starlette app with lifespan to mount in FastAPI.
- Audio formats: input 16-bit PCM 16 kHz mono; output 16-bit PCM 24 kHz mono.
Measured live on 20 Nov 2026 (AI Studio key, ADK 2.15.0, demo path Mumbai -> Tirupati):
- `gemini-3.8-live-extended-thinking` **does not call tools**, at `thinking_level` low, medium or high. It speaks the filler, spends 67-98 thinking tokens, reports `interaction_status=IN_PROGRESS`, then never emits `tool_call`; at medium it finishes with "I'm sorry, but a system error occurred while trying to get that information" — a server-side failure after the model decided to call. **Not our wiring**: reproduced outside ADK in a raw `google-genai` live loop with the declaration shape its own docs prescribe (OpenAPI `parameters` + `behavior: NON_BLOCKING` + `thinkingConfig`), and with ADK's `parametersJsonSchema` shape — identical both ways, while `gemini-3.8-live` calls the same tool first try. It also refuses the TEXT modality (audio-only) and refuses a session with no `thinking_level`. Google's own Live API model comparison lists `gemini-3.8-live` as the default for low-latency voice agents, so that is now ours. Retry the primary with `KEHDO_MODEL`.
- Tool `behavior`: BLOCKING beats NON_BLOCKING on `gemini-3.8-live`. NON_BLOCKING made the model re-issue calls while results were in flight (`find_stations` 5x for 2 places, `search_trains` 11x for 6 stations): first screen 9.5s, train list 24.2s. BLOCKING: every tool once, 3.1s and 8.9s.
- SkillToolset works inside `run_live` (risk #3 closed), but `discovery_mode=LAZY` left the model skipping skills entirely. EAGER puts the catalogue in the system instruction and it loads the right skill on its first move.
- `SessionResumptionConfig(transparent=True)` is Vertex-only; the AI Studio backend rejects the whole session. Use handle-based. But continuity does not depend on it: a second `run_live` on the same ADK session replays the session's events into the new live connection (`contents: 5` after one turn), and the agent answers mid-journey questions from that history with no tool call. So §10 statelessness rests on the session store, and the resumption handle only saves replaying it. The gateway takes `?session=<id>` and emits `{"type":"session","id":...}` on connect so the app can reconnect into the same conversation.
- Hindi/Marathi: it answers in Hindi but romanises unless the prompt demands Devanagari explicitly.

## 7. Data
- Real: stations and timetables from `datameet/railways` (CC0), loaded into Postgres, plus hand-written Hindi/Marathi/English aliases for demo cities (Mumbai cluster: CSMT, DR, LTT, BDTS, TNA, KYN; Tirupati: TPTY).
- Mock: seat availability, fare, booking, PNR, cancellation/refund, payment, OTP. Include deliberate duplicate results across Mumbai stations so the agent's merging shows in the demo.

## 8. Frontend note
Pratham already has JSX screens for the React Native app. Reuse and extend them; do not redesign from scratch. Map each `ui_reply.type` to a component and keep screen content per `docs/04-screen-specs.md`.

## 9. Placeholders
Tool and skill names in the docs (`find_stations`, `search_trains`, `ui_reply`, `train-search`, ...) are placeholders pending renaming by Pratham. Keep names in one constants module so renaming is one change.

## 10. Working rules for agents
- Ask before changing anything in §3.
- Keep docs in sync: if you change an interface, update `docs/01-architecture.md`.
- Prefer small vertical slices: voice round trip → one tool → one `ui_reply` on screen, then grow.
- Log every agent turn (transcript, tools, args, latency, reply type) for the accuracy eval.
