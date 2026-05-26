# Setup & Installation

## Prerequisites

1. **Node.js 18+** — https://nodejs.org/en/download
2. **Google Cloud project** with the following APIs enabled:
   - Google Calendar API
   - Gmail API
   - Google Sheets API
   - Admin SDK Directory API
3. **Gemini API key** — https://aistudio.google.com/app/apikey

## Google Cloud OAuth Setup

1. Go to https://console.cloud.google.com/apis/credentials
2. Create an **OAuth 2.0 Client ID** → Application type: **Chrome App**
3. Copy the **Client ID** and paste it into `manifest.json` at `oauth2.client_id`

## Build the Extension

```bash
cd meet-ai-agent
npm install
npm run build
```

The compiled extension will be in `dist/`.

## Load in Chrome

1. Open `chrome://extensions`
2. Enable **Developer mode** (top right toggle)
3. Click **Load unpacked**
4. Select the `dist/` folder

## Configure the Extension

1. Click the Meet AI Agent icon → **Settings** (gear icon)
2. Enter your **Gemini API key**
3. Click **Create new** under Google Sheets to auto-create a log spreadsheet
4. Make sure Calendar and Gmail are toggled on

## First Run

1. Join a Google Meet call at https://meet.google.com
2. The side panel opens automatically
3. Grant Google account permissions when prompted
4. Captions are auto-enabled — speak naturally and action cards will appear

## Development (watch mode)

```bash
npm run dev
```

Reload the extension in `chrome://extensions` after each build.
