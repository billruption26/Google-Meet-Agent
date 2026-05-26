export const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';
export const GEMINI_DEFAULT_MODEL = 'gemini-2.0-flash';

export function geminiApiUrl(model: string): string {
  return `${GEMINI_API_BASE}/${model}:generateContent`;
}

export const GROQ_API_BASE = 'https://api.groq.com/openai/v1/chat/completions';
export const GROQ_DEFAULT_MODEL = 'llama-3.3-70b-versatile';

export const CHUNK_WORD_LIMIT = 200;
export const CHUNK_TIME_LIMIT_MS = 45_000;
// Minimum gap between any two Gemini calls — prevents speaker-turn bursts from
// blowing past the free-tier 15 RPM limit (15 req/min ≈ 1 per 4s; 20s gives plenty of headroom)
export const MIN_FLUSH_INTERVAL_MS = 20_000;
export const CAPTIONS_TIMEOUT_MS = 60_000;        // timeout after captions stop mid-meeting
export const CAPTIONS_INITIAL_TIMEOUT_MS = 240_000; // 4 min — lobby + join + manual CC enable
export const UNDO_TIMEOUT_MS = 5_000;
export const CONFIDENCE_PARKING_LOT_THRESHOLD = 0.5;
export const SHEETS_RETRY_ATTEMPTS = 3;

export const CAPTION_SELECTORS = [
  '[aria-live="polite"][aria-atomic="false"]',
  '[data-message-text]',
] as const;

export const MEETING_URL_PATTERN = /^https:\/\/meet\.google\.com\/[a-z]{3}-[a-z]{4}-[a-z]{3}/;

export const STORAGE_KEYS = {
  GEMINI_API_KEY: 'geminiApiKey',
  GEMINI_MODEL: 'geminiModel',
  SHEETS_ID: 'sheetsId',
  INTEGRATIONS: 'integrationsEnabled',
  MEETING_CONTEXT: 'meetingContext',
  AUTH_TOKEN: 'authToken',
  AI_PROVIDER: 'aiProvider',
  GROQ_API_KEY: 'groqApiKey',
  GROQ_MODEL: 'groqModel',
} as const;
