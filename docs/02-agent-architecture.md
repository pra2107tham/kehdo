# Kehdo — Agent Architecture (v1)

Status: CONFIRMED direction, 19 Nov 2026. Supersedes earlier coarse-tool designs in kehdo-architecture-m2.md (D5, D10).
Names of tools and skills below are placeholders; renaming pending.

## 1. One-line summary
One voice agent on Gemini Live (extended thinking), run by Google ADK as a goal-driven ReAct loop. It loads skills on demand, calls small data tools over MCP, and ends every turn with one structured UI reply.

## 2. Principles
1. The agent thinks; tools stay small and reliable. No hard-coded conversation flow.
2. Goal in the system prompt, steps chosen by the model (ReAct: reason -> act -> observe -> repeat).
3. Know-how lives in skills, loaded only when needed. The system prompt stays short.
4. Talk in the user's language; call tools in English text and codes.
5. Screens come from UI-reply tool arguments (schema-checked JSON), never from free text.
6. Money is guarded: booking and cancelling need an explicit user confirm.
7. Instances are stateless; state lives in the session store and the booking draft.

## 3. Components
| Layer | What | Runs on |
|---|---|---|
| App | PWA: mic, speaker, renders UI replies, tap = same APIs | Browser |
| Voice gateway + agent | ADK Runner, run_live, one WebSocket per user | Cloud Run |
| Model | gemini-3.8-live-extended-thinking, thinking level low | Gemini API |
| Skills | SKILL.md folders loaded via ADK SkillToolset | Bundled with agent |
| Data tools (MCP) | Stations, trains, availability/fare, booking, tickets | Cloud Run services |
| Knowledge (RAG) | Rules docs (refund, Tatkal, ID) via Flash + File Search | Gemini API |
| Stores | Postgres (bookings, stations, ADK sessions), Firestore (turn logs) | Cloud SQL / Firestore |

## 4. The loop (one user turn)
1. User speaks (Hindi/Marathi/mixed). Model hears audio directly.
2. Model reasons against the goal. If it needs know-how, it calls load_skill (e.g. train-search).
3. Model calls data tools, in parallel where useful (e.g. find_stations for origin and destination, then search_trains for each station pair).
4. Model reads results, reasons again: dedupe, merge, decide if it must ask the user.
5. While working it speaks short filler ("Mumbai se Tirupati dekh raha hoon...").
6. Final step: loads/follows reply-format skill and calls ui_reply exactly once.
7. Gateway validates ui_reply against schema, sends it to the app, model speaks a short line.
8. User taps or speaks; loop continues with full context (change station, date, train any time).

## 5. Tools (placeholders)
Data (MCP, also used by the tap UI):
- find_stations(query) -> candidates (code, name, city, nearby)
- search_trains(from_code, to_code, date) -> compact list
- check_availability(train_no, date, class) / get_fare(...)
- create_booking(draft, confirm_token) / cancel_booking(pnr, confirm_token)
- list_tickets(user) / ticket_status(pnr)
Knowledge:
- ask_knowledge(question_en) -> {answer_en, sources[], found}
Skills (ADK SkillToolset, auto-generated):
- list_skills, load_skill, load_skill_resource
UI:
- ui_reply(type: text | single_choice | multi_choice | list, text, options[{label, value}], items[])

All tools NON_BLOCKING (required by the extended-thinking model).

## 6. Skills (placeholders)
- train-search: how to resolve stations, when to ask vs use all, how to fan out pairs, dedupe rules, what to show.
- booking: passenger details, login gate, review, confirm, payment.
- cancel-refund: preview, rules lookup via ask_knowledge, confirm.
- reply-format: choosing the reply type, language rules, examples of ui_reply.
System prompt = goal + persona + language rules + "load the matching skill before acting" + guardrails.

## 7. Language
- User sees/hears native language; labels for places in English; help text in native language.
- Model reasons over native input; writes tool arguments in English text and codes.
- RAG: model rewrites the question in English before ask_knowledge; answer explained back in native language.
- Station names: alias + phonetic matching inside find_stations.

## 8. Structured output
- Live models do not support structured output, so UI comes from ui_reply arguments.
- Gateway validates (Pydantic). Invalid -> tool error -> model fixes and retries.
- App maps type -> component (text, radio, checkbox, list card).

## 9. Context management
1. Live API context window compression (sliding window) for the audio session (131k token input limit).
2. ADK EventsCompactionConfig: LLM summaries by turn interval or token threshold.
3. Hygiene: booking draft in session state (not chat), compact tool results, drop raw search lists once options are shown, skills unloaded from need once used (loaded on demand only).

## 10. Statelessness and sessions
- ADK DatabaseSessionService on Postgres; booking draft written after each tool call.
- Live session resumption handle stored; on reconnect any instance resumes, or starts fresh and injects a state summary.
- Gateway/app track interaction_status (IN_PROGRESS / IDLE), not just turnComplete.

## 11. Guardrails
- create_booking / cancel_booking require confirm_token issued only by a user tap or spoken yes on the review screen.
- Tools return plain errors on invalid state; the model reads and recovers.
- ask_knowledge found=false -> agent says not sure, points to official source. Refund amounts come from the tool, not the docs.

## 12. Streaming to the user
Forward run_live events to the app: transcripts, tool calls as step chips ("Searching Dadar -> Tirupati"), spoken filler, final ui_reply.

## 13. Risks / verify on day 1
1. ADK support for gemini-3.8-live-extended-thinking (interaction_status, NON_BLOCKING-only). Latest ADK notes seen mention 3.1 Flash Live, not 3.8. Spike: ADK bidi demo with the model string swapped. Fallback A: gemini-3.8-live in ADK. Fallback B: thin google-genai Live loop reusing the same tools/skills.
2. Extended Thinking is GA on the Gemini API but private preview on Gemini Enterprise Agent Platform (Vertex). Use a Gemini API key; check whether Google Cloud credits cover Gemini API billing.
3. SkillToolset inside run_live. Fallback: plain function tool returning SKILL.md text.
4. ADK compaction interplay with run_live.
5. Hindi/Marathi tool-choice and reply-type accuracy: M3 eval, 20-30 scenarios per language.

## 14. Model availability (checked 19 Nov 2026)
- gemini-3.8-live-extended-thinking: GA on Gemini API (AI Studio key); private preview on Google Cloud Agent Platform.
- gemini-3.8-live: GA on both; has built-in interleaved reasoning (no thinking_level control).
- gemini-3.1-flash-live-preview: configurable thinkingLevel, legacy preview, AI Studio only (ADK lists it "not available" on Agent Platform).
- Plan: build on AI Studio key with extended-thinking; ADK switches backend via GOOGLE_GENAI_USE_ENTERPRISE env var (no code change). Google Cloud fallback = gemini-3.8-live.

## 15. Core agentic architecture — high-level overview (diagram)

```mermaid
flowchart TB
    APP["Kehdo app (PWA)<br/>voice + tap, renders UI replies"]
    GW["Voice gateway: ADK run_live on Cloud Run<br/>audio in/out, step events, ui_reply schema check"]
    APP <--> GW
    GW --> AGENT

    subgraph AGENT["Agent: gemini-3.8-live-extended-thinking (goal in system prompt)"]
        R["Reason<br/>goal, context, next step"] --> A["Act<br/>load skill / call tools (parallel ok)"]
        A --> O["Observe<br/>read results, dedupe, check gaps"]
        O -- "repeat until goal met" --> R
        O -- "ready" --> UI["Respond: ui_reply<br/>text | single_choice | multi_choice | list"]
    end

    UI --> GW

    AGENT <--> SK["Skills (SkillToolset)<br/>train-search, booking, cancel-refund, reply-format"]
    AGENT <--> DT["Data tools (MCP)<br/>find_stations, search_trains, availability, booking, tickets"]
    AGENT <--> KN["Knowledge (RAG)<br/>ask_knowledge: Flash + File Search on rule docs"]
    AGENT <--> MEM["Memory<br/>ADK session (Postgres), booking draft, compaction"]
```

How to read it:
1. App streams audio to the gateway; gateway runs the ADK live loop and streams back audio, step chips and the final UI reply.
2. Reason: model looks at the goal, conversation and state, picks the next step (no hard-coded flow).
3. Act: loads the skill it needs (know-how) and/or calls data tools; several calls can run in parallel.
4. Observe: reads results, merges duplicates, decides whether it has enough or must ask the user.
5. Loop repeats until the turn's goal is met; then Respond: exactly one ui_reply (schema-checked JSON) plus a short spoken line.
6. Around the loop: Skills (how to do things), Data tools (facts and actions), Knowledge (rules), Memory (session, booking draft, compaction).
7. Language: user's language in and out; English text and codes inside tool calls.
8. Guardrail: booking/cancel need a confirm token from the user's tap or spoken yes.

## 16. Full backend (20 Nov 2026)
App -> Gateway + agent (ADK, Cloud Run) <-> Gemini API (3.8 Live ext. thinking, Flash)
Agent -> MCP tool services on Cloud Run (also used by tap UI):
- Rail service: find_stations, search_trains, schedule, fare, live status
- Booking service: availability, create/cancel booking, list tickets, PNR status
- Knowledge service: ask_knowledge (Flash + File Search)
Providers behind adapters:
- Open rail data (real, CC0): datameet/railways stations + schedules, loaded into Postgres. Old snapshot: fine for demo, verify key trains.
- Live train API (optional): e.g. RailRadar (trains between, live status). Third-party, not official; check terms; never on the critical demo path.
- Mock IRCTC (MOCK): seat availability, booking, PNR, cancellation, payment. Real booking needs IRCTC authorised partner/agent licence.
- File Search: rule docs.
Stores: Cloud SQL Postgres (stations, bookings, ADK sessions), Firestore (turn logs), Cloud Storage (docs), Secret Manager.
Decision: real station + timetable data, mocked availability/booking/payment; same adapter interface for IRCTC partner later.
