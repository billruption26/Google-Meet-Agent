# Google Meet AI Agent — Chrome Extension Implementation Plan

## Context
Build a Chrome Extension (Manifest V3) that acts as an ambient AI executive assistant inside Google Meet. It listens to meetings via DOM caption scraping, analyzes transcript chunks with Gemini 2.0 Flash, and presents structured action cards in a collapsible native side panel. Every external action (calendar events, email drafts, Slack messages, Jira/Linear tickets) requires explicit user approval before execution. No backend server — Google Sheets is the persistence layer. Internal/developer-mode deployment targeting Google Workspace users.

---

## Architecture Overview

**Four MV3 Components:**

| Component | Location | Key Responsibility |
|---|---|---|
| Content Script | meet.google.com tab | Caption DOM scraping, meeting detection, panel open signal |
| Service Worker | Background (event-driven) | Orchestration, all external API calls, message routing |
| Side Panel | `chrome.sidePanel` native slot | React UI — action cards, approve/dismiss/undo |
| Offscreen Document | Hidden page | `tabCapture` audio fallback if captions unavailable |

**Why `chrome.sidePanel` over injected iframe:** Native Chrome sidebar (available since Chrome 114) avoids z-index battles with Meet's overlays, survives DOM re-renders, and is keyboard-shortcut accessible without any Meet UI interference.

**Why content script holds the transcript buffer:** The service worker can be terminated by Chrome after 30s of idle. The content script persists for the meeting lifetime. Only chunks are sent to the service worker for Gemini calls. Session state is recovered via `chrome.storage.session`.

---

## Full Project Structure

```
meet-ai-agent/
├── manifest.json
├── package.json / tsconfig.json / vite.config.ts
│
├── src/
│   ├── background/
│   │   └── service-worker.ts          # Central orchestrator
│   │
│   ├── content/
│   │   ├── index.ts                   # Entry point
│   │   ├── caption-scraper.ts         # MutationObserver — highest-risk file
│   │   ├── meeting-detector.ts        # URL pattern + join confirmation
│   │   └── side-panel-injector.ts     # Opens chrome.sidePanel on meeting join
│   │
│   ├── sidepanel/
│   │   ├── index.html / index.tsx
│   │   ├── App.tsx
│   │   ├── components/
│   │   │   ├── ActionCard.tsx         # Approve / Edit / Dismiss card
│   │   │   ├── ActionQueue.tsx        # Prioritized scrollable list
│   │   │   ├── NudgeCard.tsx          # Facilitator suggestions
│   │   │   ├── PanelHeader.tsx        # Status badge + collapse toggle
│   │   │   ├── UndoToast.tsx          # 5-second countdown after approval
│   │   │   └── SettingsDrawer.tsx     # Per-meeting preferences
│   │   ├── hooks/
│   │   │   ├── useActionQueue.ts
│   │   │   └── useTranscript.ts
│   │   └── stores/
│   │       ├── actionStore.ts         # Zustand
│   │       └── settingsStore.ts
│   │
│   ├── offscreen/
│   │   ├── offscreen.html
│   │   └── offscreen.ts              # tabCapture + Gemini STT fallback
│   │
│   ├── ai/
│   │   ├── gemini-client.ts           # Gemini API wrapper (Flash + Pro)
│   │   ├── prompt-builder.ts          # System + per-chunk user prompt
│   │   ├── response-parser.ts         # Schema validation + deduplication
│   │   └── chunking-engine.ts        # Trigger logic (200 words / 45s / speaker turn)
│   │
│   ├── integrations/
│   │   ├── auth/
│   │   │   ├── google-auth.ts         # chrome.identity wrapper
│   │   │   └── slack-auth.ts          # PKCE OAuth via launchWebAuthFlow
│   │   ├── calendar.ts
│   │   ├── gmail.ts
│   │   ├── slack.ts
│   │   ├── jira.ts
│   │   └── linear.ts
│   │
│   ├── persistence/
│   │   ├── sheets-client.ts           # Sheets API wrapper
│   │   ├── sheets-schema.ts           # Sheet column definitions
│   │   ├── local-cache.ts             # chrome.storage.local
│   │   └── sync-engine.ts            # Async write queue with retry
│   │
│   ├── shared/
│   │   ├── types.ts                   # All shared TypeScript types
│   │   ├── constants.ts               # Timing, selector config
│   │   ├── message-bus.ts            # Typed cross-component contracts ← define first
│   │   └── utils.ts
│   │
│   └── options/
│       ├── options.html / options.tsx # Integration setup + API keys
│
├── public/icons/
└── tests/
    ├── unit/
    │   ├── caption-scraper.test.ts
    │   ├── prompt-builder.test.ts
    │   ├── response-parser.test.ts
    │   └── chunking-engine.test.ts
    ├── fixtures/
    │   ├── sample-transcripts.ts      # 10 realistic meeting scenarios
    │   ├── gemini-responses.ts        # Recorded API response snapshots
    │   └── mock-dom.ts               # jsdom replica of Meet caption DOM
    └── integration/
        ├── sheets-client.test.ts
        └── calendar.test.ts
```

---

## Data Flow

```
MEET DOM (Content Script)
  MutationObserver → caption-scraper.ts
       │ MSG: CAPTION_FRAGMENT
       ▼
SERVICE WORKER
  chunking-engine.ts (buffer: 200 words OR 45s OR speaker-turn)
       │ [transcript chunk + 2-sentence carry-over context]
       ▼
  gemini-client.ts → Gemini 2.0 Flash API
       │ [structured JSON]
       ▼
  response-parser.ts
       ├── actions[] → actionStore → MSG: NEW_ACTION_CARD → Side Panel
       ├── nudges[] → nudgeQueue → MSG: NEW_NUDGE → Side Panel
       └── sentiment → if HIGH_TENSION: MSG: LISTEN_ONLY_MODE

SIDE PANEL (User approves card)
       │ MSG: ACTION_APPROVED + payload
       ▼
SERVICE WORKER
  Integration Router → calendar.ts / gmail.ts / slack.ts / jira.ts / linear.ts
       │ [execution result]
       ▼
  sync-engine.ts → Google Sheets (ActionLog, MeetingHistory)
       │
       ▼
  MSG: ACTION_COMPLETE → UndoToast (5-second countdown)
```

---

## Caption Scraping Strategy (Highest-Risk Component)

Google Meet's DOM is obfuscated and can change silently. Use a **4-layer fallback chain** evaluated in order:

1. **Aria roles** — `[aria-live="polite"][aria-atomic="false"]`
2. **Data attributes** — `[data-message-text]`, `[data-sender-name]`
3. **Class heuristics** — elements whose className matches `/^[A-Z][a-zA-Z0-9]{5,}$/` with speech-like text update cadence
4. **Structural heuristics** — div inside captions overlay region, updating at >2 words/sec

Log which layer resolved to `ErrorLog` sheet on every meeting join. If Layer 1+2 fail and Layer 3/4 is active, show a warning badge in the panel header.

**Auto-enable captions:** Dispatch a synthetic `KeyboardEvent` for the `c` shortcut on meeting join. Store the result in `chrome.storage.session`.

**Fallback path:** If no captions detected for 60 seconds during an active meeting (video tiles visible), offer a one-click "Switch to audio capture" in the panel. The offscreen document handles `chrome.tabCapture` + Gemini Speech-to-Text.

---

## Gemini Prompt Architecture

**Models:**
- `gemini-2.0-flash` — all real-time chunk analysis (target: <1.5s latency)
- `gemini-1.5-pro` — end-of-meeting summary only (not in critical path)

**System prompt (set once per meeting):** Injects meeting context (organizer, attendees, calendar title, agenda items, user's name). Sets tone: "You are quiet, precise, and invisible. Output ONLY valid JSON."

**Per-chunk user prompt structure:**
```
[CONTEXT_CARRY] last 2 sentences from previous chunk [/CONTEXT_CARRY]
[TRANSCRIPT] speaker-labeled text [/TRANSCRIPT]
```

**Required JSON response schema** (enforced via `responseMimeType: "application/json"` + Gemini `responseSchema`):
```json
{
  "actions": [{
    "id": "uuid",
    "type": "CALENDAR_EVENT | EMAIL | SLACK_MESSAGE | JIRA_TICKET | LINEAR_ISSUE | FOLLOW_UP | REMINDER",
    "title": "max 8 words",
    "triggerQuote": "exact words that triggered this",
    "confidence": 0.0-1.0,
    "assignee": "name or null",
    "assigneeEmail": "email or null",
    "deadline": "ISO 8601 or null",
    "suggestedPayload": { /* type-specific fields */ }
  }],
  "nudges": [{
    "type": "TIME_CHECK | OFF_TOPIC | MISSING_AGENDA_ITEM | DECISION_NEEDED",
    "message": "max 15 words",
    "priority": "low | medium | high"
  }],
  "sentiment": {
    "signal": "calm | tense | frustrated | confused | energized",
    "listenOnlyRecommended": false,
    "confidence": 0.0-1.0
  }
}
```

**Prompt settings:** `temperature: 0.2`, `maxOutputTokens: 1024`. On JSON parse failure, retry once with an explicit correction prefix, then discard and log to ErrorLog.

**Deduplication:** Each action gets a hash of `(type + assignee + normalized_description)`. Service worker maintains a seen-hashes set per meeting session in `chrome.storage.session`.

---

## Action Card UX

**Card anatomy:**
```
┌──────────────────────────────────────────────────────┐
│ [ICON] Schedule Meeting                  ● HIGH CONF │
│                                                      │
│  "Let's sync Tuesday — can you set that up Sarah?"  │
│                                                      │
│  ▸ With: Sarah Chen (sarah@co.com)                  │
│  ▸ Time: Tuesday ~2pm  ▸ Duration: 30 min           │
│                                                      │
│  [  Approve  ]  [ Edit ]  [ Dismiss ]                │
└──────────────────────────────────────────────────────┘
```

**Card states:** `PENDING → EDITING → APPROVED → EXECUTING → DONE | FAILED`
Cards below 0.5 confidence go to a **Parking Lot** section at the bottom (de-emphasized).

**Undo:** 5-second toast after approval. Clicking Undo either cancels pending execution or calls the integration's delete endpoint (Calendar delete, Sheets row update, Gmail draft delete, Slack `chat.delete`).

**Priority ordering:** Explicit deadline → assignee is the current user → confidence descending → arrival time ascending.

**Critical wording:** Email cards always read "Create draft email to X" — never "Send email to X."

---

## Integration Details

### Google Calendar
- Auth: `chrome.identity.getAuthToken()` — no separate OAuth flow
- Pre-load current meeting's calendar event on join (title, agenda, attendees)
- Attendee name → email resolution: search meeting DOM attendee list, then Google Directory API
- Undo: `DELETE /calendar/v3/calendars/primary/events/{id}`

### Gmail
- Scope: `https://www.googleapis.com/auth/gmail.compose`
- Always create a DRAFT (`POST /gmail/v1/users/me/drafts`) — never send directly
- Undo: `DELETE /gmail/v1/users/me/drafts/{id}`

### Slack (Post-Sprint — deferred)
PKCE OAuth via `launchWebAuthFlow` is complex. Implement after MVP validated. Core ops when built: `chat.postMessage`, `users.list`, `chat.delete` (undo).

### Jira Cloud (Post-Sprint — deferred, API access uncertain)
When available: personal API key in options page, `Authorization: Basic base64(email:apiKey)`, `POST /rest/api/3/issue`, `DELETE` for undo.

### Linear (Post-Sprint — deferred)
Implement after Jira is validated. GraphQL API at `https://api.linear.app/graphql`.

**All integrations are optional.** Cards for disconnected integrations show "Connect [service] to execute" instead of Approve.

---

## Google Sheets Schema (MVP — 2 Sheets)

Workbook auto-created on first run named `"Meet AI Agent — [user email]"`.

**Sheet: `ActionLog`**

| Column | Description |
|---|---|
| action_id | UUID |
| meeting_id | UUID per session |
| meeting_title | From calendar or "Untitled Meeting" |
| meeting_date | ISO 8601 |
| action_type | CALENDAR_EVENT, EMAIL, JIRA_TICKET, etc. |
| action_title | Short title from Gemini (max 8 words) |
| trigger_quote | Verbatim words that triggered the card |
| status | APPROVED, DISMISSED, UNDONE, FAILED |
| actioned_at | When user approved/dismissed |
| confidence_score | 0.0–1.0 |

**Sheet: `UserProfile`** (single row per user, updated after each meeting)

| Column | Description |
|---|---|
| user_email | From Google Identity |
| total_meetings | Running count |
| integrations_enabled | JSON: `{calendar: true, gmail: true, jira: true}` |
| last_active_at | ISO 8601 |

**sync-engine.ts:** Async write queue, batches via `batchUpdate`, non-blocking (Sheets failure never affects UI or action execution), `chrome.storage.local` as buffer if Sheets unavailable.

---

## User Segment Tracking (Post-Sprint)

Deferred from 5-day MVP. Track `totalMeetings` in `chrome.storage.local` and `UserProfile` sheet now; use it post-sprint to gate the FIRST_TIME / ACTIVE / DORMANT / POWER UX variants described in the PXD.

---

## Implementation Phases — 5-Day Sprint

### What's in scope (MVP)
- Caption scraping → Gemini analysis → action cards in side panel
- Google Calendar (create event + undo)
- Gmail (create draft + undo)
- Sheets ActionLog (2 sheets: ActionLog + UserProfile)
- Basic sentiment → Listen-Only mode (keyword heuristic via Gemini response)
- Nudge cards for off-topic and time-check signals

### What's deferred (post-demo)
- Jira (API access unclear within 5 days)
- Slack OAuth (complex PKCE flow)
- Linear (duplicate of Jira)
- tabCapture audio fallback
- End-of-meeting summary (Gemini 1.5 Pro pass)
- Onboarding flows + user segment gating
- SettingsDrawer per-meeting preferences
- Full unit/integration test suite (manual QA only during sprint)

---

### Day 1 — Extension Scaffold + Caption Scraping
**Goal:** Extension installed, side panel opens on meeting join, raw transcript visible in the panel.

- `manifest.json`, Vite + `@crxjs/vite-plugin` build pipeline
- `message-bus.ts` — define all typed message contracts first (prevents cascading refactors)
- `meeting-detector.ts` — URL regex `/meet.google.com/[a-z]{3}-[a-z]{4}-[a-z]{3}/` + join confirmation element
- `caption-scraper.ts` — MutationObserver, 4-layer selector fallback, 300ms debounce, speaker turn events
- Auto-enable captions via synthetic `KeyboardEvent` for `c` shortcut
- Side panel opens via `chrome.sidePanel`, shows raw transcript stream (debug view)
- `chunking-engine.ts` — accumulate buffer, trigger at 200 words / 45s / speaker turn

**Exit criteria:** Join a Meet call → side panel opens → speak for 2 minutes → transcript chunks appear in the panel.

---

### Day 2 — Gemini Integration + Action Cards
**Goal:** Transcript chunks go to Gemini, structured cards appear in the panel with Approve/Dismiss.

- `gemini-client.ts` — Gemini 2.0 Flash, API key from `chrome.storage.local` (set in options page)
- `prompt-builder.ts` — system prompt (meeting context) + per-chunk user prompt with `[CONTEXT_CARRY]`
- `response-parser.ts` — JSON schema validation, deduplication hash set, one retry on parse failure
- React side panel: `ActionCard`, `ActionQueue`, `UndoToast`, `StatusBadge`, `PanelHeader`
- Zustand `actionStore` + `chrome.runtime.sendMessage` wiring
- Parking Lot section for confidence < 0.5

**Exit criteria:** Speak scripted "project sync with Mark who is out sick" scenario → CALENDAR_EVENT and FOLLOW_UP cards appear → Approve triggers 5s Undo toast → Dismiss removes card.

---

### Day 3 — Google Calendar + Gmail
**Goal:** Approved Calendar and Email cards execute real actions.

- `google-auth.ts` — `chrome.identity.getAuthToken()` wrapper with silent refresh on 401
- Pre-load current meeting's calendar event on join (title, agenda, attendees for context)
- `calendar.ts` — `POST /calendar/v3/.../events` (create) + `DELETE` (undo)
- Attendee name → email: search meeting DOM participant list, fallback to Directory API
- `gmail.ts` — always `POST /gmail/v1/users/me/drafts` (never send directly), `DELETE` on undo
- Card wording enforced: "Create draft email to X" — never "Send email to X"
- Options page: Gemini API key input field

**Exit criteria:** Approve Calendar card → event appears in Google Calendar → Undo → deleted. Approve Email card → draft appears in Gmail → Undo → deleted.

---

### Day 4 — Sheets Logging + Sentiment + Polish
**Goal:** All actions logged, tense meetings trigger Listen-Only mode, Edit mode works, options page clean.

- Google Sheets: workbook auto-created on first run via Sheets API
  - `ActionLog` sheet (action_id, meeting_id, type, title, trigger_quote, status, actioned_at, confidence)
  - `UserProfile` sheet (meeting count, integrations enabled, last active)
- `sync-engine.ts` — async write queue, `batchUpdate`, non-blocking (Sheets failure never blocks UI)
- Sentiment: if `sentiment.listenOnlyRecommended === true` in Gemini response → broadcast `LISTEN_ONLY_MODE` → suppress new cards, show status badge
- `NudgeCard.tsx` for TIME_CHECK and OFF_TOPIC nudges
- Edit mode for action cards (inline form pre-populated from `suggestedPayload`)
- `options/options.tsx` — clean UI for Gemini API key + Google scopes connection
- Error states: disconnected integration shows "Connect [service] to execute" instead of Approve

**Exit criteria:** After a test meeting, ActionLog sheet has rows for all approved/dismissed actions. Speak tense script → Listen-Only badge appears. Edit a card before approving → edited payload used for execution.

---

### Day 5 — QA + Buffer
**Goal:** Demo-ready. No crashes, graceful handling of the PXD scenarios.

- Run full manual QA checklist (see Testing section)
- Fix critical bugs found in QA
- Service worker recovery: verify `chrome.storage.session` state survives service worker restart
- Verify Undo works for both Calendar and Gmail within 5 seconds
- Verify side panel collapse/expand doesn't disrupt the Meet call
- Buffer for any Day 1-4 spillover

---

## Key Architectural Invariants

1. **No action executes without user approval** — service worker never calls an integration API without an explicit `ACTION_APPROVED` message from a user gesture in the side panel
2. **Transcript text never persists** — only action items and short trigger quotes stored; full transcript is in-memory only, discarded after Gemini processes it
3. **Service worker is stateless** — all durable state in `chrome.storage.session` (meeting state) or `chrome.storage.local` (prefs, tokens)
4. **Integrations are optional** — extension works fully without any integrations connected
5. **Side panel never blocks Meet UI** — native `chrome.sidePanel` only; no DOM overlays

---

## manifest.json Key Permissions

```json
{
  "permissions": ["sidePanel", "storage", "identity", "offscreen", "tabs", "activeTab", "scripting"],
  "optional_permissions": ["tabCapture"],
  "host_permissions": [
    "https://meet.google.com/*",
    "https://www.googleapis.com/*",
    "https://generativelanguage.googleapis.com/*"
  ],
  "oauth2": {
    "client_id": "YOUR_CLIENT_ID.apps.googleusercontent.com",
    "scopes": [
      "https://www.googleapis.com/auth/calendar",
      "https://www.googleapis.com/auth/gmail.compose",
      "https://www.googleapis.com/auth/spreadsheets",
      "https://www.googleapis.com/auth/directory.readonly"
    ]
  }
}
```

`tabCapture` is `optional_permissions` to avoid alarming Chrome permission warnings on install. Request lazily with `chrome.permissions.request()` only when the fallback path is triggered.

---

## Testing Strategy (5-Day Sprint: Manual QA Only)

Full unit/integration test suite is post-sprint. For the demo, rely on:

### Meeting Simulation Scripts (speak these into a Meet test room at `meet.google.com/new`)
1. **Calendar trigger:** "We need to sync with Mark on Tuesday — can someone set up a 30-minute call?"
2. **Email trigger:** "Can you draft an update to the VP with the current status before end of day?"
3. **Listen-Only trigger:** "I'm really frustrated, this is the third time this has been raised and nothing changes." (tense phrasing → Listen-Only badge should appear, no new cards)
4. **Nudge trigger:** Spend 5 minutes discussing an off-topic subject → TIME_CHECK or OFF_TOPIC nudge should appear
5. **No-action check:** General small talk with no tasks → zero cards should appear

### Manual QA Checklist
```
[ ] Install unpacked extension in fresh Chrome profile (Workspace account)
[ ] Join meet.google.com/new → side panel opens automatically
[ ] Captions auto-enable (or enable manually — agent tracks state)
[ ] Speak script #1 → Calendar card appears within 15 seconds
[ ] Approve Calendar card → event appears in Google Calendar
[ ] Undo within 5s → event deleted
[ ] Speak script #2 → Email card appears, labeled "Create draft email to..."
[ ] Approve Email card → Gmail draft created (NOT sent)
[ ] Undo Gmail draft → draft deleted
[ ] Speak script #3 → Listen-Only status badge appears, no new cards generated
[ ] Speak script #4 → NudgeCard appears in panel
[ ] Speak script #5 → confirm zero cards generated
[ ] Dismiss a card → verify logged with status DISMISSED in ActionLog sheet
[ ] After meeting: verify ActionLog sheet has rows for all approved/dismissed actions
[ ] Edit a card → confirm edited payload (not AI suggestion) used for execution
[ ] Collapse/expand side panel mid-meeting → Meet call unaffected
```

---

## Top Risks

| Risk | Mitigation |
|---|---|
| Meet DOM changes break captions | 4-layer fallback + weekly ErrorLog review + audio fallback path |
| Service worker termination | Content script holds buffer; session state in `chrome.storage.session` |
| Gemini latency spikes | Cards marked with detection age; circuit breaker after 3 timeouts >8s |
| False positive actions erode trust | Confidence thresholding, trigger quote always shown, edit mode, Parking Lot |
| Slack/Jira token exposure | AES-GCM encrypted with user's Google `sub` as PBKDF2 key material |
| Sheets rate limits | Non-blocking async write queue, `batchUpdate`, `chrome.storage.local` buffer |

---

## Bootstrap Commands

```bash
npm create vite@latest meet-ai-agent -- --template react-ts
cd meet-ai-agent
npm install @crxjs/vite-plugin zustand @google/generative-ai
npm install -D vitest jsdom @vitest/coverage-v8
# Configure vite.config.ts with crxjs plugin
# chrome://extensions → Developer mode → Load unpacked → dist/
```

**Google Cloud setup required:**
- Enable: Gemini API, Calendar API, Gmail API, Sheets API, Directory API
- Create OAuth 2.0 client ID (Chrome Extension type) with the extension's ID
