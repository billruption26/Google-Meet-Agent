import { GROQ_API_BASE, GROQ_DEFAULT_MODEL, STORAGE_KEYS } from '@/shared/constants';
import { GeminiNetworkError, GeminiQuotaError } from './gemini-client';

export async function callGroq(
  systemPrompt: string,
  userPrompt: string,
  options: { mimeType?: string; temperature?: number } = {}
): Promise<string> {
  const stored = await chrome.storage.local.get([STORAGE_KEYS.GROQ_API_KEY, STORAGE_KEYS.GROQ_MODEL]);
  const apiKey: string = stored[STORAGE_KEYS.GROQ_API_KEY] ?? '';
  const model: string = stored[STORAGE_KEYS.GROQ_MODEL] || GROQ_DEFAULT_MODEL;

  if (!apiKey) {
    throw new Error('Groq API key not configured. Open extension options to add it.');
  }

  const isJsonMode = options.mimeType !== 'text/plain';

  let response: Response;
  try {
    response = await fetch(GROQ_API_BASE, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        temperature: options.temperature ?? 0.2,
        max_tokens: 1024,
        // JSON mode requires the word "JSON" in the system prompt (already present)
        ...(isJsonMode ? { response_format: { type: 'json_object' } } : {}),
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
      // Groq returns retry-after as an HTTP header (seconds), not in the JSON body
      const retryAfterHeader = response.headers.get('retry-after');
      const retryAfterMs = retryAfterHeader ? parseInt(retryAfterHeader) * 1000 : 60_000;
      throw new GeminiQuotaError(retryAfterMs, body.slice(0, 200));
    }
    throw new Error(`Groq API error ${response.status}: ${body}`);
  }

  const data = await response.json();
  return data?.choices?.[0]?.message?.content ?? '';
}
