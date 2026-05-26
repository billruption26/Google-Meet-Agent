import { STORAGE_KEYS } from '@/shared/constants';
import { callGemini } from './gemini-client';
import { callGroq } from './groq-client';

export { GeminiQuotaError, GeminiNetworkError } from './gemini-client';

export async function callAI(
  systemPrompt: string,
  userPrompt: string,
  options: { mimeType?: string; temperature?: number } = {}
): Promise<string> {
  const stored = await chrome.storage.local.get(STORAGE_KEYS.AI_PROVIDER);
  const provider: string = stored[STORAGE_KEYS.AI_PROVIDER] ?? 'groq';
  if (provider === 'gemini') return callGemini(systemPrompt, userPrompt, options);
  return callGroq(systemPrompt, userPrompt, options);
}
