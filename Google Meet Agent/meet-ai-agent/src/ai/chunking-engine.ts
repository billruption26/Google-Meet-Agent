import { CHUNK_WORD_LIMIT, CHUNK_TIME_LIMIT_MS, MIN_FLUSH_INTERVAL_MS } from '@/shared/constants';
import { countWords } from '@/shared/utils';
import { callAI, GeminiNetworkError, GeminiQuotaError } from './ai-client';
import { buildSystemPrompt, buildChunkPrompt } from './prompt-builder';
import { parseGeminiResponse } from './response-parser';
import type { CaptionFragment, MeetingContext, GeminiResponse, Action, GeminiSentiment } from '@/shared/types';

type OnChunkResult = (result: GeminiResponse) => Promise<void>;
type OnAIError = (reason: string) => void;
type OnQuotaError = (retryAfterMs: number) => void;

export class ChunkingEngine {
  private buffer: string[] = [];
  private lastFlushTime = Date.now();
  private lastSpeaker = '';
  private timer: ReturnType<typeof setInterval> | null = null;
  private recentActions: Action[] = [];
  private lastSentiment: GeminiSentiment | null = null;
  private systemPrompt: string;
  private disabled = false;
  private nextAllowedCallTime = 0;

  constructor(
    context: MeetingContext,
    private readonly onResult: OnChunkResult,
    private readonly onError?: OnAIError,
    private readonly onQuotaError?: OnQuotaError,
    initialNextAllowedCallTime = 0,
  ) {
    this.systemPrompt = buildSystemPrompt(context);
    this.nextAllowedCallTime = initialNextAllowedCallTime;
    this.timer = setInterval(() => this.maybeFlush(false), CHUNK_TIME_LIMIT_MS);
  }

  ingest(fragment: CaptionFragment): void {
    if (this.disabled) return;
    const line = `${fragment.speaker}: ${fragment.text}`;
    this.buffer.push(line);

    const speakerChanged = fragment.speaker !== this.lastSpeaker && this.lastSpeaker !== '';
    this.lastSpeaker = fragment.speaker;

    const wordCount = countWords(this.buffer.join(' '));
    if (wordCount >= CHUNK_WORD_LIMIT || speakerChanged) {
      this.maybeFlush(true);
    }
  }

  private async maybeFlush(force: boolean): Promise<void> {
    if (this.buffer.length === 0 || this.disabled) return;

    const now = Date.now();
    const elapsed = now - this.lastFlushTime;
    // Always enforce the minimum gap — prevents speaker-turn bursts hitting RPM limits
    if (elapsed < MIN_FLUSH_INTERVAL_MS) return;
    // Non-forced flushes also require the full interval
    if (!force && elapsed < CHUNK_TIME_LIMIT_MS) return;

    // Respect quota backoff — keep accumulating, try again next tick
    if (now < this.nextAllowedCallTime) return;

    const transcript = this.buffer.join('\n');
    this.buffer = [];
    this.lastFlushTime = now;
    console.log('[MeetAI] Flushing chunk to AI, words:', countWords(transcript));

    try {
      const userPrompt = buildChunkPrompt({
        transcript,
        contextCarry: { recentActions: this.recentActions.slice(-3), sentiment: this.lastSentiment },
      });
      const raw = await callAI(this.systemPrompt, userPrompt);
      const result = parseGeminiResponse(raw);
      console.log('[MeetAI] AI response received, actions:', result.actions.length, 'nudges:', result.nudges.length);

      this.lastSentiment = result.sentiment;
      this.recentActions = [
        ...this.recentActions,
        ...result.actions.map((a) => ({ ...a, status: 'PENDING' as const, createdAt: Date.now() })),
      ].slice(-10);

      await this.onResult(result);
    } catch (err) {
      if (err instanceof GeminiNetworkError) {
        console.warn('[MeetAI] Gemini unreachable — disabling AI processing', err.message);
        this.disabled = true;
        if (this.timer) { clearInterval(this.timer); this.timer = null; }
        this.onError?.(err.message);
      } else if (err instanceof GeminiQuotaError) {
        console.warn('[MeetAI] Quota exceeded — backing off', err.retryAfterMs, 'ms');
        this.nextAllowedCallTime = Date.now() + err.retryAfterMs;
        // Restore transcript so it's included in the next flush
        this.buffer = [transcript, ...this.buffer];
        this.onQuotaError?.(err.retryAfterMs);
      } else {
        console.error('[MeetAI] Chunk processing error', err);
      }
    }
  }

  flush(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    this.maybeFlush(true);
  }
}
