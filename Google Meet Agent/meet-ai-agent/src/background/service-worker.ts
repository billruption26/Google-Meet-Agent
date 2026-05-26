import { onMessage, sendToTab } from '@/shared/message-bus';
import { STORAGE_KEYS } from '@/shared/constants';
import { ChunkingEngine } from '@/ai/chunking-engine';
import { routeAction, registerAction } from '@/integrations/router';
import { syncEngine } from '@/persistence/sync-engine';
import type { MeetingContext, Action } from '@/shared/types';

let chunkingEngine: ChunkingEngine | null = null;
let activeMeetingTabId: number | null = null;

// Factored out so we can recreate after a service worker restart
function createChunkingEngine(context: MeetingContext, savedQuotaTime: number): ChunkingEngine {
  return new ChunkingEngine(
    context,
    async (geminiResponse) => {
      const tabId = activeMeetingTabId;
      if (!tabId) return;

      await sendToTab(tabId, {
        type: 'ACTIONS_DETECTED',
        payload: {
          actions: geminiResponse.actions.map((a) => ({
            ...a,
            status: 'PENDING' as const,
            createdAt: Date.now(),
          })),
          nudges: geminiResponse.nudges.map((n) => ({
            ...n,
            id: crypto.randomUUID(),
          })),
          sentiment: geminiResponse.sentiment,
        },
      });

      if (geminiResponse.sentiment.listenOnlyRecommended) {
        await sendToTab(tabId, { type: 'SET_LISTEN_ONLY', payload: { value: true } });
      }

      const hydratedActions: Action[] = geminiResponse.actions.map((a) => ({
        ...a,
        status: 'PENDING' as const,
        createdAt: Date.now(),
      }));
      hydratedActions.forEach(registerAction);
      syncEngine.queueActions(hydratedActions, context);
    },
    (reason) => {
      if (activeMeetingTabId) {
        sendToTab(activeMeetingTabId, { type: 'AI_UNAVAILABLE', payload: { reason } });
      }
    },
    (retryAfterMs) => {
      const nextAllowed = Date.now() + retryAfterMs;
      chrome.storage.session.set({ quotaNextAllowedAt: nextAllowed });
      if (activeMeetingTabId) {
        sendToTab(activeMeetingTabId, { type: 'AI_QUOTA_EXCEEDED', payload: { retryAfterMs } });
      }
    },
    savedQuotaTime,
  );
}

// Restore active meeting session on every SW startup. Stored as a named promise so the
// onMessage handler can await it — guaranteeing activeMeetingTabId is set before any
// CAPTION_FRAGMENT (or other) message is processed. Without this await, the first message
// that wakes a restarted worker arrives before the async storage read resolves, causing
// activeMeetingTabId to be null and the fragment to be silently dropped.
const restorationPromise: Promise<void> = chrome.storage.session
  .get(['activeTabId', STORAGE_KEYS.MEETING_CONTEXT, 'quotaNextAllowedAt'])
  .then((stored) => {
    if (stored.activeTabId && stored[STORAGE_KEYS.MEETING_CONTEXT]) {
      activeMeetingTabId = stored.activeTabId as number;
      const savedQuotaTime: number = (stored.quotaNextAllowedAt as number) ?? 0;
      chunkingEngine = createChunkingEngine(stored[STORAGE_KEYS.MEETING_CONTEXT] as MeetingContext, savedQuotaTime);
      console.log('[MeetAI] Restored meeting session, tabId:', activeMeetingTabId);
    }
  });

// Open side panel when user clicks the extension icon
chrome.action.onClicked.addListener((tab) => {
  if (tab.id) {
    chrome.sidePanel.open({ tabId: tab.id });
  }
});

onMessage(async (event, sender) => {
  await restorationPromise; // no-op after first call; guarantees activeMeetingTabId is set
  switch (event.type) {
    case 'MEETING_STARTED': {
      const context: MeetingContext = event.payload;
      activeMeetingTabId = sender.tab?.id ?? null;
      console.log('[MeetAI] MEETING_STARTED received, tabId:', activeMeetingTabId, 'title:', context.title);

      const quotaStore = await chrome.storage.session.get('quotaNextAllowedAt');
      const savedQuotaTime: number = quotaStore.quotaNextAllowedAt ?? 0;

      // Persist both context and tabId so they survive service worker restarts
      await chrome.storage.session.set({
        [STORAGE_KEYS.MEETING_CONTEXT]: context,
        activeTabId: activeMeetingTabId,
      });

      chunkingEngine = createChunkingEngine(context, savedQuotaTime);
      console.log('[MeetAI] ChunkingEngine created');
      break;
    }

    case 'CAPTION_FRAGMENT': {
      // Self-bootstrap if MEETING_STARTED was dropped while the service worker was sleeping
      if (!chunkingEngine && sender.tab?.id) {
        const stored = await chrome.storage.session.get([STORAGE_KEYS.MEETING_CONTEXT, 'quotaNextAllowedAt']);
        if (stored[STORAGE_KEYS.MEETING_CONTEXT]) {
          activeMeetingTabId = sender.tab.id;
          const savedQuota = (stored.quotaNextAllowedAt as number) ?? 0;
          chunkingEngine = createChunkingEngine(stored[STORAGE_KEYS.MEETING_CONTEXT] as MeetingContext, savedQuota);
          chrome.storage.session.set({ activeTabId: activeMeetingTabId });
          console.log('[MeetAI] Bootstrapped from storage via CAPTION_FRAGMENT, tabId:', activeMeetingTabId);
        }
      }
      chunkingEngine?.ingest(event.payload);
      if (activeMeetingTabId) {
        sendToTab(activeMeetingTabId, { type: 'CAPTION_FRAGMENT_FORWARD', payload: event.payload });
      }
      // Write to session storage as a durable second path — side panel reads this on
      // mount and via onChanged, so it works even if the tab message is dropped.
      chrome.storage.session.get('transcriptBuffer').then((s) => {
        const buf = (s.transcriptBuffer as typeof event.payload[]) ?? [];
        chrome.storage.session.set({
          transcriptBuffer: [...buf, event.payload].slice(-50),
          captionsActive: true,
        });
      });
      break;
    }

    case 'CAPTIONS_UNAVAILABLE': {
      chrome.storage.session.set({ captionsActive: false });
      if (activeMeetingTabId) {
        await sendToTab(activeMeetingTabId, { type: 'CAPTIONS_UNAVAILABLE' });
      }
      break;
    }

    case 'ACTION_APPROVED': {
      const { actionId, editedPayload } = event.payload;
      const tabId = activeMeetingTabId;
      if (!tabId) break;

      // Set status to EXECUTING
      await sendToTab(tabId, {
        type: 'ACTION_STATUS_UPDATE',
        payload: { actionId, status: 'EXECUTING' },
      });

      try {
        const result = await routeAction(actionId, editedPayload);
        await sendToTab(tabId, {
          type: 'ACTION_STATUS_UPDATE',
          payload: { actionId, status: 'DONE', executionResult: result },
        });
        // Notify UI that undo is available
        // The side panel handles the 5s toast directly
      } catch (err) {
        console.error('[MeetAI] Action execution failed', err);
        await sendToTab(tabId, {
          type: 'ACTION_STATUS_UPDATE',
          payload: { actionId, status: 'FAILED' },
        });
      }
      break;
    }

    case 'ACTION_UNDO': {
      const { actionId } = event.payload;
      try {
        await routeAction(actionId, undefined, true /* undo */);
      } catch (err) {
        console.error('[MeetAI] Undo failed', err);
      }
      break;
    }

    case 'MEETING_ENDED': {
      chunkingEngine?.flush();
      chunkingEngine = null;
      activeMeetingTabId = null;
      await chrome.storage.session.remove([
        STORAGE_KEYS.MEETING_CONTEXT, 'activeTabId', 'transcriptBuffer', 'captionsActive',
      ]);
      syncEngine.flush();
      break;
    }
  }
});

// GET_USER_INFO needs sendResponse (async), so it lives outside the typed onMessage wrapper.
chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg?.type !== 'GET_USER_INFO') return false;
  chrome.identity.getProfileUserInfo({ accountStatus: chrome.identity.AccountStatus.ANY }, (info) => {
    sendResponse({ email: info?.email ?? '', name: '' });
  });
  return true; // keep message channel open for async sendResponse
});

chrome.runtime.onInstalled.addListener(() => {
  console.log('[MeetAI] Extension installed');
});
