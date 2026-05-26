import { appendActionLogRow } from './sheets-client';
import { sleep } from '@/shared/utils';
import { SHEETS_RETRY_ATTEMPTS } from '@/shared/constants';
import type { Action, MeetingContext } from '@/shared/types';

interface QueueItem {
  values: string[];
  attempts: number;
}

class SyncEngine {
  private queue: QueueItem[] = [];
  private processing = false;

  queueActions(actions: Action[], context: MeetingContext): void {
    for (const action of actions) {
      this.queue.push({
        values: [
          action.id,
          context.meetingId,
          context.title,
          context.startTime,
          action.type,
          action.title,
          action.triggerQuote,
          action.status,
          new Date().toISOString(),
          String(action.confidence),
        ],
        attempts: 0,
      });
    }
    this.drain();
  }

  private async drain(): Promise<void> {
    if (this.processing || this.queue.length === 0) return;
    this.processing = true;

    while (this.queue.length > 0) {
      const item = this.queue[0];
      try {
        await appendActionLogRow(item.values);
        this.queue.shift();
      } catch (err) {
        item.attempts++;
        if (item.attempts >= SHEETS_RETRY_ATTEMPTS) {
          console.warn('[MeetAI] Sheets write failed permanently, dropping row', err);
          this.queue.shift();
        } else {
          await sleep(1000 * item.attempts);
        }
      }
    }

    this.processing = false;
  }

  flush(): void {
    this.drain();
  }
}

export const syncEngine = new SyncEngine();
