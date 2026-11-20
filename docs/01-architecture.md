# Kehdo — System Architecture

Version 1.0 · 20 Nov 2026 · Google Startup Buildathon India 2026 (city build 20–21 Nov)
Owner: Pratham · Status: confirmed direction. Tool and skill names are placeholders until renamed.

Diagrams use Mermaid. They render on GitHub, Notion, Obsidian, VS Code (Markdown Preview Mermaid) and mermaid.live.

---

## 1. What Kehdo is

A voice-first train booking app for tier 2/3 India. Users speak Hindi, Marathi or a mix; an AI agent finds stations and trains, asks only what it must, shows tappable options, and books after an explicit confirm. A full tap UI works without voice.

Scope for the build: trains (hero), Hindi + Marathi demo, mock booking/payment, real station and timetable data.

---

## 2. Design principles

1. The agent thinks; tools stay small and reliable. No hard-coded conversation flow.
2. Goal in the system prompt; the model chooses each step (ReAct: reason → act → observe → repeat).
3. Know-how lives in skills, loaded on demand. The system prompt stays short.
4. User's language in and out; English text and codes inside tool calls.
5. Screens come from `ui_reply` tool arguments (schema-checked JSON), never from free text.
6. Money is guarded: booking and cancelling need an explicit user confirm.
7. Instances are stateless; state lives in the session store and booking draft.
8. Every provider sits behind an adapter, so mock → real is a config change.

---

## 3. High-level system (backend)

```mermaid
flowchart TB
    APP["Kehdo app (PWA)<br/>voice + tap"]

    subgraph CR["Google Cloud Run"]
        GW["Gateway + agent (ADK)<br/>ReAct loop · skills · sessions · ui_reply check"]
        subgraph MCP["MCP tool services (also used by tap UI)"]
            RAIL["Rail service<br/>stations · trains · fare · status"]
            BOOK["Booking service<br/>availability · book · cancel · tickets"]
            KNOW["Knowledge service<br/>rules RAG"]
        end
    end

    GEM["Gemini API<br/>gemini-3.8-live-extended-thinking · gemini-3.8-flash"]

    subgraph PROV["Providers behind adapters"]
        OPEN["Open rail data (real, CC0)<br/>datameet/railways"]
        LIVE["Live train API (optional)<br/>e.g. RailRadar"]
        MOCK["Mock IRCTC + payment (MOCK)<br/>seats · PNR · refund"]
        FS["Gemini File Search<br/>rule documents"]
    end

    subgraph STORE["Stores"]
        PG[("Cloud SQL Postgres<br/>stations · bookings · ADK sessions")]
        FB[("Firestore<br/>turn logs")]
        GCS[("Cloud Storage<br/>rule docs")]
        SM["Secret Manager"]
    end

    APP <-->|WebSocket audio + events| GW
    GW <--> GEM
    GW <--> RAIL & BOOK & KNOW
    RAIL --> OPEN & LIVE
    BOOK --> MOCK
    KNOW --> FS
    GCS --> FS
    RAIL & BOOK --> PG
    GW --> PG & FB
    GW -.-> SM
```

| Component | Responsibility | Tech | Runs on |
|---|---|---|---|
| Kehdo app | Mic/speaker, renders `ui_reply`, tap flows call same APIs | PWA (React) | Browser |
| Gateway + agent | One WebSocket per user, ADK `run_live`, ReAct loop, skills, validation, step events | Python, FastAPI, Google ADK | Cloud Run (min 1, long timeout, session affinity) |
| Model | Hears, reasons, calls tools, speaks | `gemini-3.8-live-extended-thinking` (thinking low) | Gemini API |
| Rail service | `find_stations`, `search_trains`, schedule, fare, live status | Python + MCP | Cloud Run |
| Booking service | Availability, `create_booking`, `cancel_booking`, `list_tickets`, PNR | Python + MCP | Cloud Run |
| Knowledge service | `ask_knowledge` = Flash + File Search on rule docs | Python + MCP | Cloud Run |
| Postgres | Stations + aliases, bookings, passengers, ADK sessions | Cloud SQL | Google Cloud |
| Firestore | Per-turn logs for accuracy eval | Firestore | Google Cloud |

---

## 4. Core agent: ReAct loop

```mermaid
flowchart LR
    U(["User speaks / taps"]) --> R
    subgraph AGENT["Agent · gemini-3.8-live-extended-thinking · goal in system prompt"]
        R["Reason<br/>goal, context, next step"] --> A["Act<br/>load skill · call tools (parallel ok)"]
        A --> O["Observe<br/>read results · dedupe · find gaps"]
        O -->|"repeat until goal met"| R
        O -->|"ready"| UI["Respond<br/>ui_reply + short spoken line"]
    end
    A <--> SK["Skills"]
    A <--> DT["Data tools (MCP)"]
    A <--> KN["Knowledge (RAG)"]
    R <--> MEM["Memory: session · booking draft · compaction"]
    UI --> U
```

How it works:
1. Reason: model checks the goal, conversation and booking draft, picks the next step.
2. Act: loads the skill it needs and/or calls data tools; independent calls run in parallel.
3. Observe: reads results, merges duplicates, decides if it has enough or must ask.
4. Loop until the turn's goal is met, then exactly one `ui_reply` plus a short spoken line.
5. While working, the model speaks filler ("Mumbai se Tirupati dekh raha hoon…"); the gateway shows step chips.

Model notes: extended thinking supports only NON_BLOCKING (async) tools; track `interaction_status` (IN_PROGRESS / IDLE), not only `turnComplete`. Fallback model: `gemini-3.8-live` (GA on Google Cloud; built-in interleaved reasoning).

---

## 5. One turn end to end: "Mumbai se Tirupati ka ticket chahiye"

```mermaid
sequenceDiagram
    autonumber
    actor U as User
    participant App
    participant GW as Gateway (ADK)
    participant M as Gemini Live (thinking)
    participant Rail as Rail service
    U->>App: speaks (Hindi)
    App->>GW: audio stream
    GW->>M: audio
    M->>GW: load_skill("train-search")
    GW-->>M: skill instructions
    par resolve both ends
        M->>Rail: find_stations("Mumbai")
        M->>Rail: find_stations("Tirupati")
    end
    Rail-->>M: Mumbai: CSMT, DR, LTT, BDTS, TNA, KYN
    Rail-->>M: Tirupati: TPTY (only one)
    Note over M: One Tirupati station, no need to ask.<br/>Many in Mumbai, ask or use all.
    M->>GW: ui_reply(single_choice, "Kaunse station se?", options)
    GW->>App: validated JSON → radio options + voice line
    U->>App: taps "Sab Mumbai stations"
    App->>GW: value ALL_MUMBAI
    GW->>M: user choice
    par fan out over pairs
        M->>Rail: search_trains(CSMT, TPTY, date)
        M->>Rail: search_trains(LTT, TPTY, date)
        M->>Rail: search_trains(KYN, TPTY, date)
    end
    Rail-->>M: ~30 results (with duplicates)
    Note over M: merge by train_no + date,<br/>rank, pick useful options
    M->>GW: ui_reply(list, items, chips: Subah / Shaam / Sasta)
    GW->>App: train cards + spoken summary
```

---

## 6. Tools, skills and UI reply (placeholders)

Data tools (MCP; same APIs serve the tap UI):

| Tool | Input | Output |
|---|---|---|
| `find_stations` | query (any language) | candidates: code, name, city, nearby |
| `search_trains` | from_code, to_code, date | compact list: train_no, name, dep, arr, duration, classes |
| `check_availability` / `get_fare` | train_no, date, class | status, fare |
| `create_booking` | draft, confirm_token | PNR, status |
| `cancel_booking` | pnr, confirm_token | refund amount (calculated), status |
| `list_tickets` / `ticket_status` | user / pnr | tickets, coach, status |
| `ask_knowledge` | question_en | answer_en, sources[], found |

Skills (ADK SkillToolset: `list_skills`, `load_skill`, `load_skill_resource`):

| Skill | Contains |
|---|---|
| train-search | resolve stations, ask vs use all, fan out pairs, dedupe, what to show |
| booking | passengers, login gate, review, confirm, payment |
| cancel-refund | preview, rules via `ask_knowledge`, confirm |
| reply-format | choosing reply type, language rules, `ui_reply` examples |

UI reply (one per turn):

```json
{
  "type": "single_choice",
  "text": "कोणत्या स्टेशनवरून जायचं?",
  "options": [
    {"label": "Dadar", "value": "DR"},
    {"label": "Thane", "value": "TNA"},
    {"label": "Sab Mumbai stations", "value": "ALL_MUMBAI"}
  ]
}
```

`type`: `text` | `single_choice` | `multi_choice` | `list`. The gateway validates with Pydantic; on error the tool returns the error, the model fixes and retries. The app maps type → component.

---

## 7. Language handling

```mermaid
flowchart LR
    IN["User speech<br/>Hindi / Marathi / mixed"] --> M["Agent reasons<br/>over native input"]
    M -->|"English text + codes"| T["Tools<br/>find_stations · search_trains · ask_knowledge"]
    T -->|"codes + English facts"| M
    M --> OUT["Reply in user's language<br/>place names in English, help text native"]
```

- Station names: alias + phonetic matching inside `find_stations` (मुंबई, Bambai, Mumbai → cluster).
- Rules RAG: the agent rewrites the question in English, `ask_knowledge` retrieves English rule chunks, the agent explains back natively. Refund amounts come from the booking tool, never from documents.
- Coverage: `gemini-3.8-live` family handles 97 languages with auto-detection; new language = aliases + UI strings + test phrases.

---

## 8. Money guardrail

```mermaid
stateDiagram-v2
    [*] --> Collecting
    Collecting --> Results: trains shown
    Results --> Passengers: train + class chosen
    Passengers --> Review
    Review --> Login: user taps Confirm (issues confirm_token)
    Login --> Payment
    Payment --> Ticketed: create_booking(confirm_token)
    Ticketed --> CancelPreview: user asks to cancel
    CancelPreview --> Cancelled: user confirms (confirm_token)
    Review --> Collecting: user changes anything
```

The conversation is free-form; only the two money actions check state and a confirm token issued by a real tap or spoken yes. Invalid calls return a plain error the agent can read and recover from.

---

## 9. Data model (core)

```mermaid
erDiagram
    USER ||--o{ PASSENGER : saves
    USER ||--o{ BOOKING : makes
    BOOKING ||--|{ BOOKING_PASSENGER : includes
    BOOKING ||--o| PAYMENT : paid_by
    BOOKING ||--o| CANCELLATION : may_have
    STATION ||--o{ STATION_ALIAS : known_as
    STATION }o--|| CITY : belongs_to
    USER {
        uuid id PK
        string phone
        string lang
    }
    PASSENGER {
        uuid id PK
        string name
        int age
        string gender
    }
    BOOKING {
        uuid id PK
        string pnr
        string train_no
        date journey_date
        string from_code
        string to_code
        string class
        string status
    }
    PAYMENT {
        uuid id PK
        int amount
        string status
        string provider
    }
    STATION {
        string code PK
        string name
        string city_id FK
    }
    STATION_ALIAS {
        string alias
        string lang
        string phonetic_key
        string station_code FK
    }
    CITY {
        string id PK
        string name
    }
```

Firestore holds per-turn logs (transcript, tools called, args, latency, ui_reply type) for the accuracy eval.

---

## 10. Context, sessions and statelessness

1. Live API context window compression (sliding window) for the audio session (131k input tokens).
2. ADK `EventsCompactionConfig`: LLM summaries by turn interval or token threshold.
3. Hygiene: booking draft in session state (not chat), compact tool results, drop raw search lists once options are shown.
4. ADK `DatabaseSessionService` on Postgres; draft written after each tool call.
5. Live session resumption handle stored; any instance can resume, or start fresh and inject a state summary.

---

## 11. Data sources and what is real

| Need | Build (20–21 Nov) | Later |
|---|---|---|
| Stations, timetables | Real: datameet/railways (CC0) in Postgres + Hindi/Marathi aliases | Refreshed official feed via partner |
| Live running status | Optional: third-party API (e.g. RailRadar), off the critical demo path | Partner feed |
| Seat availability, fare, booking, PNR, cancel | Mock IRCTC adapter | IRCTC authorised partner / PSP API |
| Payment | Mock | Google Pay API for India (UPI + cards, needs merchant onboarding) |
| OTP login | Mock | Real phone OTP |
| Rule documents | Real IRCTC rule text in File Search | Same |

Real booking requires IRCTC authorisation: agents are licensed and created through principal service providers. The adapter keeps the swap to a config change.

---

## 12. Deployment

```mermaid
flowchart LR
    DEV["Antigravity / AI Studio<br/>dev"] --> CB["Cloud Build"]
    CB --> AR["Artifact Registry"]
    AR --> RUN1["Cloud Run: gateway-agent<br/>min 1 · timeout 60 min · session affinity"]
    AR --> RUN2["Cloud Run: rail-svc"]
    AR --> RUN3["Cloud Run: booking-svc"]
    AR --> RUN4["Cloud Run: knowledge-svc"]
    RUN1 & RUN2 & RUN3 --> SQL[("Cloud SQL")]
    RUN1 --> FST[("Firestore")]
```

Backend switch: ADK uses `GOOGLE_GENAI_USE_ENTERPRISE=FALSE` (AI Studio key, extended thinking available) or `TRUE` (Google Cloud; use `gemini-3.8-live`).

---

## 13. Risks and day-1 checks

| # | Risk | Check | Fallback |
|---|---|---|---|
| 1 | ADK support for `gemini-3.8-live-extended-thinking` (interaction_status, async-only tools) | Run ADK bidi demo with model swapped | `gemini-3.8-live` in ADK, or thin `google-genai` loop with same tools |
| 2 | Extended thinking is private preview on Google Cloud | Use Gemini API key | `gemini-3.8-live` on Google Cloud |
| 3 | SkillToolset inside `run_live` | Load one skill live | Plain tool returning SKILL.md text |
| 4 | Compaction with live sessions | Long session test | Live API compression + state summary |
| 5 | Hindi/Marathi tool choice and reply type | M3 eval, 20–30 scenarios per language | Raise thinking level; prompt/skill fixes |
| 6 | Credits cover Gemini API? | Ask organisers | Google Cloud + `gemini-3.8-live` |
| 7 | AI cost per booking vs fee earned | Measure tokens/minutes per booking | Shorter voice turns, tap for repeats |

---

## 14. Build order (2 days)

1. Gateway + live audio loop in Hindi; one tool call → one `ui_reply` on screen.
2. Load datameet stations/timetables; aliases for demo cities.
3. Rail service tools; agent loop with train-search skill.
4. Mock IRCTC adapter; booking skill; confirm-token guard.
5. PWA screens rendering the four reply types; ticket screen.
6. Knowledge service with rule docs; cancel-refund skill.
7. Turn logging + small accuracy script for the pitch.

---

## 15. Tech stack (MVP, confirmed 20 Nov 2026)

Frontend: React Native (Expo). Backend: Python. AI: Google AI Studio API key. Hosting: local first, Google Cloud Run when needed.

| Layer | Choice |
|---|---|
| App | Expo (React Native) + TypeScript, Expo Router, dev build (not Expo Go: audio needs native modules) |
| UI | NativeWind (Tailwind for RN), react-native-reanimated for motion |
| Mic capture | `@siteed/expo-audio-studio`: real-time PCM chunks, 16 kHz mono |
| Voice playback | `react-native-audio-api` (Software Mansion, Web Audio API for RN): gapless 24 kHz PCM queue |
| Transport | One WebSocket (native RN WebSocket) to the backend |
| App state | Zustand |
| Backend language | Python 3.12, `uv` |
| API + socket | FastAPI (WebSocket for voice, REST for tap UI) |
| Agent | Google ADK (`run_live`, SkillToolset, McpToolset, compaction) |
| Model | `gemini-3.8-live-extended-thinking` via AI Studio key (`GOOGLE_GENAI_USE_ENTERPRISE=FALSE`); RAG via `gemini-3.8-flash` + File Search |
| Tools | FastMCP server exposing rail, booking, knowledge tools; same functions behind REST |
| Schemas | Pydantic v2 (`ui_reply`, tool I/O) |
| Station matching | `rapidfuzz` + phonetic keys + `indic-transliteration` |
| Database | PostgreSQL (Docker locally; Cloud SQL if hosted) with SQLAlchemy 2 + asyncpg; turn logs in a Postgres table for MVP |
| Data | datameet/railways import script, mock IRCTC JSON |
| Hosting (when needed) | Cloud Run (backend containers), Secret Manager (API key) |
| Testing | pytest; ADK eval for agent scenarios |

MVP deployables (split later without code changes):
1. `agent-gateway`: FastAPI WebSocket + ADK agent
2. `tools`: FastMCP + REST, modules `rail/`, `booking/`, `knowledge/`

Repo layout:
```
kehdo/
  mobile/          # Expo app
  backend/
    gateway/       # FastAPI WebSocket + ADK agent, skills/, prompts/
    tools/         # FastMCP + REST: rail/, booking/, knowledge/
    shared/        # Pydantic schemas
    data/          # datameet import, aliases, mock trains
    eval/          # Hindi/Marathi scenarios
  docker-compose.yml   # postgres + gateway + tools
```

Day-1 risk: RN audio. Test mic streaming and gapless playback on a real Android phone first.
