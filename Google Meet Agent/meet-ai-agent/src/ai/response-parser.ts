import { generateId } from '@/shared/utils';
import type { GeminiResponse, GeminiAction, GeminiNudge, GeminiSentiment } from '@/shared/types';

const EMPTY_RESPONSE: GeminiResponse = {
  actions: [],
  nudges: [],
  sentiment: { signal: 'calm', listenOnlyRecommended: false, confidence: 0 },
};

export function parseGeminiResponse(raw: string): GeminiResponse {
  if (!raw.trim()) return EMPTY_RESPONSE;

  try {
    // Strip possible markdown code fences
    const cleaned = raw.replace(/^```json\n?/, '').replace(/\n?```$/, '').trim();
    const parsed = JSON.parse(cleaned);

    const actions: GeminiAction[] = (parsed.actions ?? []).map((a: GeminiAction) => ({
      id: a.id || generateId(),
      type: a.type,
      title: a.title ?? '',
      triggerQuote: a.triggerQuote ?? '',
      confidence: typeof a.confidence === 'number' ? a.confidence : 0,
      assignee: a.assignee ?? null,
      assigneeEmail: a.assigneeEmail ?? null,
      deadline: a.deadline ?? null,
      suggestedPayload: a.suggestedPayload ?? {},
    }));

    const nudges: GeminiNudge[] = (parsed.nudges ?? []).map((n: GeminiNudge) => ({
      type: n.type,
      message: n.message ?? '',
      priority: n.priority ?? 'low',
    }));

    const rawSentiment = parsed.sentiment ?? {};
    const sentiment: GeminiSentiment = {
      signal: rawSentiment.signal ?? 'calm',
      listenOnlyRecommended: rawSentiment.listenOnlyRecommended ?? false,
      confidence: typeof rawSentiment.confidence === 'number' ? rawSentiment.confidence : 0,
    };

    return { actions, nudges, sentiment };
  } catch (err) {
    console.error('[MeetAI] Failed to parse Gemini response', err, raw);
    return EMPTY_RESPONSE;
  }
}
