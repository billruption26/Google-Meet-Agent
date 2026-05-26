# Google Meet AI Agent

**Your AI-powered meeting co-pilot.** Never lose track of action items again — this Chrome extension listens to your Google Meet calls and automatically surfaces tasks, follow-ups, and calendar invites the moment they're mentioned.

---

## What Does It Do?

The Google Meet AI Agent sits quietly in a side panel while you're in a meeting. As the conversation flows, it reads the live captions and uses AI to spot the moments when someone says *"Can you send me that report?"*, *"Let's schedule a call for Thursday"*, or *"I'll follow up with the client"*. Those moments become **action cards** that appear instantly in your side panel — ready for you to approve, edit, or dismiss with one click.

When you approve a card, the extension can automatically draft the email, create the calendar event, or copy a formatted summary to your clipboard. It also monitors the tone of the meeting and gives you a gentle nudge when things go off-track or a decision is being delayed.

---

## Key Features

- **Real-time action detection** — spots tasks, follow-ups, calendar events, email drafts, and reminders as they are spoken
- **One-click actions** — approve a card to instantly draft an email or create a calendar invite in Google Workspace (or copy a summary to your clipboard if integrations aren't set up)
- **Undo support** — changed your mind? A 5-second undo button appears after every action is executed
- **Meeting nudges** — alerts you when the conversation goes off-topic, a decision is being avoided, or the meeting is running long
- **Sentiment monitoring** — detects when the room is getting tense and can suggest switching to listen-only mode
- **Live transcript** — a running transcript of everything said is available in the side panel
- **Chat assistant** — ask questions about the meeting in real time (e.g. *"What did we agree on for the budget?"*)
- **Action log** — every detected action is automatically saved to a Google Sheet for later review
- **Works with Groq (free) or Google Gemini** — you choose which AI provider to use

---

## How to Install

This extension is not yet in the Chrome Web Store. You will load it manually — it takes about 2 minutes and requires no technical knowledge.

### Step 1 — Get a free AI API key

The extension needs an AI key to analyse your captions. The easiest option is **Groq**, which has a generous free tier.

1. Go to [console.groq.com](https://console.groq.com) and create a free account.
2. Click **API Keys** in the left menu, then **Create API Key**.
3. Copy the key — you will need it in Step 4.

> **Alternative:** If you prefer Google's AI, get a free Gemini key at [aistudio.google.com](https://aistudio.google.com) → *Get API key*.

### Step 2 — Download the extension

1. Go to the [Releases page](../../releases) of this repository.
2. Download the file named `meet-ai-agent-vX.X.X.zip`.
3. Unzip it to a permanent folder on your computer (e.g. `Documents/meet-ai-agent`). Do not delete this folder after installing.

### Step 3 — Load it into Chrome

1. Open Chrome and type `chrome://extensions` in the address bar.
2. Toggle on **Developer mode** in the top-right corner.
3. Click **Load unpacked**.
4. Select the folder you unzipped in Step 2.

The extension icon (a small chat bubble) will appear in your Chrome toolbar. If you don't see it, click the puzzle piece icon and pin it.

### Step 4 — Add your API key

1. Right-click the extension icon and choose **Options**, or click the ⚙ gear icon inside the side panel.
2. Paste your Groq API key into the **Groq API Key** field.
3. Click **Save**.

That's it — you're ready to go.

---

## How to Use

1. **Join any Google Meet call.** The extension detects the meeting automatically.
2. **Click the extension icon** in your Chrome toolbar to open the side panel. It will slide in on the right side of your screen alongside the meeting.
3. **Talk normally.** Within 30–45 seconds of someone mentioning an action item, a card will appear in the side panel.
4. **Review the card** — the extension shows you the exact words that triggered it. Click **Approve** to execute the action, **Edit** to adjust the details first, or **Dismiss** to discard it.

> **Tip:** For the best results, make sure **live captions are turned on** in Google Meet. The extension will try to enable them automatically, but you can also turn them on manually via the CC button at the bottom of the meeting screen.

---

## Optional: Google Workspace Integrations (Calendar & Gmail)

Out of the box, approved actions are copied to your clipboard as a formatted summary. If you want the extension to **automatically create calendar events and draft emails** on your behalf, you need to connect it to your Google account.

This is an advanced setup that requires a Google Cloud project and OAuth credentials. Full instructions are in [SETUP_OAUTH.md](./SETUP_OAUTH.md). *(This step is entirely optional — the extension works without it.)*

---

## Privacy & Security

**Your captions are sent to an AI API for analysis.** Here is a plain-language breakdown of what happens with your data:

| Data | Where it goes | Why |
|------|--------------|-----|
| Meeting captions (in chunks) | Groq or Google Gemini API | To detect action items using AI |
| Your API key | Stored locally in Chrome only | Never sent anywhere except the AI provider |
| Meeting context (title, attendees) | Included with each AI request | Helps the AI understand who is speaking |
| Action log | Your own Google Sheet (if configured) | Your personal record of detected actions |

- The extension **only activates on `meet.google.com`** — it does not run on any other website.
- It does **not** track your browsing history.
- It does **not** record audio.
- Groq's and Google's AI APIs process your request and do not retain conversation data beyond their standard API terms. Review [Groq's privacy policy](https://groq.com/privacy-policy/) and [Google's AI policy](https://policies.google.com/privacy) if this matters for your organisation.
- If you are in a regulated industry or your meetings contain sensitive information, please review your organisation's policies before using any AI-assisted tool.

---

## Need Help?

**Something not working?** The most common issues are:

- *No action cards appearing after speaking* — check that an API key is saved in the Options page, and that live captions are enabled in Meet.
- *"API key not configured" error* — open the extension Options and re-save your key.
- *Cards appear but actions fail* — Google Workspace integrations require OAuth setup. Without it, actions copy to your clipboard instead.

**To report a bug or request a feature:**

- Open an issue on the [GitHub Issues page](../../issues) — just describe what happened and what you expected.
- Not sure how GitHub works? Send a description of the problem to the repository owner directly.

---

## For Developers

### Tech Stack

| Layer | Technology |
|-------|-----------|
| Extension platform | Chrome Manifest V3 |
| Language | TypeScript |
| UI | React + Zustand |
| Build tool | Vite |
| AI (default) | Groq — Llama 3.3 70B Versatile |
| AI (alternative) | Google Gemini 2.0 Flash |
| Caption capture | WebRTC data channel interception + DOM MutationObserver fallback |
| Persistence | Google Sheets API v4 |
| Integrations | Google Calendar API v3, Gmail API v1 |

### Build from Source

```bash
git clone <repo-url>
cd meet-ai-agent
npm install
npm run build          # production build → dist/
```

Load the `dist/` folder as an unpacked extension at `chrome://extensions`.

For a development watch build:
```bash
npm run dev
```

### Architecture Notes

- **`src/background/service-worker.ts`** — MV3 service worker; owns the `ChunkingEngine` and all AI calls
- **`src/content/`** — content scripts: `meet-inline.ts` (MAIN world, WebRTC intercept), `webrtc-bridge.ts` + `meeting-detector.ts` + `caption-scraper.ts` (ISOLATED world)
- **`src/sidepanel/`** — React side panel app; communicates with the service worker via `chrome.runtime.sendMessage`
- **`src/ai/`** — AI client, prompt builder, response parser, chunking engine
- **`src/integrations/`** — Google Calendar, Gmail, and action router

### Contributing

Pull requests are welcome. For significant changes, please open an issue first to discuss the approach. Make sure `npm run build` passes with no errors before submitting.
