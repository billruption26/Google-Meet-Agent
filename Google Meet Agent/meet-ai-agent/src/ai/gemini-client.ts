import { geminiApiUrl, GEMINI_DEFAULT_MODEL, STORAGE_KEYS } from '@/shared/constants';

export class GeminiNetworkError extends Error {
  constructor(cause: unknown) {
    super(`Gemini API unreachable: ${cause instanceof Error ? cause.message : String(cause)}`);
    this.name = 'GeminiNetworkError';
  }
}

export class GeminiQuotaError extends Error {
  retryAfterMs: number;
  constructor(retryAfterMs: number, detail: string) {
    super(`Gemini quota exceeded — retry in ${Math.ceil(retryAfterMs / 1000)}s. ${detail}`);
    this.name = 'GeminiQuotaError';
    this.retryAfterMs = retryAfterMs;
  }
}

function parseRetryAfterMs(body: string): number {
  // The API embeds retryDelay as "53s" or "53.821059748s" in the JSON error
  try {
    const json = JSON.parse(body);
    const delay: string | undefined = json?.error?.details?.find(
      (d: { '@type': string }) => d['@type'] === 'type.googleapis.com/google.rpc.RetryInfo'
    )?.retryDelay;
    if (delay) return Math.ceil(parseFloat(delay) * 1000);
  } catch { /* fall through */ }
  return 60_000; // default: 1 minute
}

export async function callGemini(
  systemPrompt: string,
  userPrompt: string,
  options: { mimeType?: string; temperature?: number } = {}
): Promise<string> {
  const stored = await chrome.storage.local.get([STORAGE_KEYS.GEMINI_API_KEY, STORAGE_KEYS.GEMINI_MODEL]);
  const apiKey: string = stored[STORAGE_KEYS.GEMINI_API_KEY] ?? '';
  const model: string = stored[STORAGE_KEYS.GEMINI_MODEL] || GEMINI_DEFAULT_MODEL;

  if (!apiKey) {
    throw new Error('Gemini API key not configured. Open extension options to add it.');
  }

  let response: Response;
  try {
    response = await fetch(`${geminiApiUrl(model)}?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        generationConfig: {
          temperature: options.temperature ?? 0.2,
          maxOutputTokens: 1024,
          // Omit responseMimeType for plain text — it's the API default and passing
          // 'text/plain' explicitly can trigger a 400 on some model versions.
          ...(options.mimeType !== 'text/plain'
            ? { responseMimeType: options.mimeType ?? 'application/json' }
            : {}),
        },
      }),
    });
  } catch (err) {
    throw new GeminiNetworkError(err);
  }

  if (!response.ok) {
    const contentType = response.headers.get('content-type') ?? '';
    const body = await response.text();
    if (contentType.includes('text/html') || body.trimStart().startsWith('<!')) {
      throw new GeminiNetworkError(`HTTP ${response.status} — proxy or firewall block detected`);
    }
    if (response.status === 429) {
      throw new GeminiQuotaError(parseRetryAfterMs(body), body.slice(0, 200));
    }
    throw new Error(`Gemini API error ${response.status}: ${body}`);
  }

  const data = await response.json();
  return data?.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
}
