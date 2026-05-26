import { useEffect, useState } from 'react';
import { onMessage, sendToBackground } from '@/shared/message-bus';
import { useActionStore } from './stores/actionStore';
import { useSettingsStore } from './stores/settingsStore';
import { PanelHeader } from './components/PanelHeader';
import { ActionQueue } from './components/ActionQueue';
import { NudgeList } from './components/NudgeList';
import { UndoToast } from './components/UndoToast';
import { IntegrationBanner } from './components/IntegrationBanner';
import { TranscriptPanel } from './components/TranscriptPanel';
import { ChatInterface } from './components/ChatInterface';
import { STORAGE_KEYS } from '@/shared/constants';
import type { CaptionFragment } from '@/shared/types';

function isOAuthConfigured(): boolean {
  const manifest = chrome.runtime.getManifest() as { oauth2?: { client_id?: string } };
  return !!manifest.oauth2?.client_id && manifest.oauth2.client_id !== '__OAUTH_CLIENT_ID__';
}

export default function App() {
  const {
    actions,
    nudges,
    listenOnlyMode,
    undoTarget,
    meetingTitle,
    transcript,
    aiUnavailable,
    quotaRetryAt,
    addActions,
    updateStatus,
    editAction,
    setListenOnly,
    setUndoTarget,
    setMeetingTitle,
  } = useActionStore();


  const { load: loadSettings } = useSettingsStore();
  const [showCaptionsWarning, setShowCaptionsWarning] = useState(false);
  const [oauthConfigured] = useState(isOAuthConfigured);
  const [activeTab, setActiveTab] = useState<'actions' | 'chat'>('actions');

  useEffect(() => {
    loadSettings();

    // Load meeting context from session storage
    chrome.storage.session.get(STORAGE_KEYS.MEETING_CONTEXT).then((data) => {
      const ctx = data[STORAGE_KEYS.MEETING_CONTEXT];
      if (ctx?.title) setMeetingTitle(ctx.title);
    });

    // Hydrate transcript + banner from session storage. This covers two cases:
    // (1) side panel opened after captions already started, (2) SW restart dropped tab messages.
    chrome.storage.session
      .get(['transcriptBuffer', 'captionsActive', STORAGE_KEYS.MEETING_CONTEXT])
      .then((stored) => {
        if (stored.transcriptBuffer) {
          (stored.transcriptBuffer as CaptionFragment[]).forEach(
            useActionStore.getState().addTranscriptLine
          );
        }
        if (stored.captionsActive === false && stored[STORAGE_KEYS.MEETING_CONTEXT]) {
          setShowCaptionsWarning(true);
        }
      });

    // Storage-based fallback path for caption events — fires even when tab messages fail.
    const onStorageChanged = (
      changes: Record<string, chrome.storage.StorageChange>,
      area: string
    ) => {
      if (area !== 'session') return;
      if (changes.transcriptBuffer) {
        const all: CaptionFragment[] = changes.transcriptBuffer.newValue ?? [];
        const last = all[all.length - 1];
        if (last) {
          useActionStore.getState().addTranscriptLine(last);
          setShowCaptionsWarning(false);
        }
      }
      if (changes.captionsActive !== undefined) {
        if (!changes.captionsActive.newValue) setShowCaptionsWarning(true);
        else setShowCaptionsWarning(false);
      }
    };
    chrome.storage.onChanged.addListener(onStorageChanged);

    // Listen for messages from service worker
    // Note: listenOnlyMode filtering is also done in the store's addActions when sentiment fires
    onMessage((event) => {
      switch (event.type) {
        case 'ACTIONS_DETECTED': {
          const currentListenOnly = useActionStore.getState().listenOnlyMode;
          addActions(
            currentListenOnly ? [] : event.payload.actions,
            event.payload.nudges,
            event.payload.sentiment
          );
          break;
        }

        case 'ACTION_STATUS_UPDATE': {
          const { actionId, status, executionResult } = event.payload;
          updateStatus(actionId, status, executionResult);
          if (status === 'DONE') {
            // Write to clipboard if this was a clipboard fallback
            if (executionResult?.clipboardText) {
              navigator.clipboard.writeText(executionResult.clipboardText).catch(() => null);
            }
            const action = useActionStore.getState().actions.find((a) => a.id === actionId);
            if (action) setUndoTarget({
              actionId: action.id,
              actionTitle: action.title,
              wasClipboard: executionResult?.resourceId === 'clipboard',
            });
          }
          break;
        }

        case 'SET_LISTEN_ONLY':
          setListenOnly(event.payload.value);
          break;

        case 'CAPTIONS_UNAVAILABLE':
          setShowCaptionsWarning(true);
          break;

        case 'CAPTION_FRAGMENT_FORWARD':
          useActionStore.getState().addTranscriptLine(event.payload);
          setShowCaptionsWarning(false); // auto-dismiss once captions are confirmed live
          break;

        case 'AI_UNAVAILABLE':
          useActionStore.getState().setAiUnavailable();
          break;

        case 'AI_QUOTA_EXCEEDED':
          useActionStore.getState().setQuotaRetryAt(Date.now() + event.payload.retryAfterMs);
          break;
      }
    });
    return () => chrome.storage.onChanged.removeListener(onStorageChanged);
  }, []);

  const handleApprove = async (id: string, editedPayload?: Record<string, unknown>) => {
    if (editedPayload) {
      editAction(id, { suggestedPayload: editedPayload, status: 'APPROVED' });
    } else {
      updateStatus(id, 'APPROVED');
    }
    await sendToBackground({ type: 'ACTION_APPROVED', payload: { actionId: id, editedPayload } });
  };

  const handleDismiss = (id: string) => {
    updateStatus(id, 'DISMISSED');
    sendToBackground({ type: 'ACTION_DISMISSED', payload: { actionId: id } });
  };

  const handleUndo = () => {
    if (!undoTarget) return;
    sendToBackground({ type: 'ACTION_UNDO', payload: { actionId: undoTarget.actionId } });
    updateStatus(undoTarget.actionId, 'UNDONE');
  };

  const pendingCount = actions.filter((a) => a.status === 'PENDING').length;

  return (
    <div className="flex flex-col h-screen bg-gray-50 text-gray-900 font-sans">
      <PanelHeader
        meetingTitle={meetingTitle}
        isListenOnlyMode={listenOnlyMode}
        activeActionsCount={pendingCount}
        onSettingsClick={() => chrome.runtime.openOptionsPage()}
      />

      {!oauthConfigured && <IntegrationBanner />}

      {showCaptionsWarning && (
        <div className="mx-4 mt-3 p-3 bg-yellow-50 border border-yellow-200 rounded text-xs text-yellow-800">
          Live captions not detected. Make sure captions are enabled in Meet.
          <button
            className="ml-2 underline"
            onClick={() => setShowCaptionsWarning(false)}
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Tab bar */}
      <div className="flex border-b border-gray-200 bg-white shrink-0">
        <button
          onClick={() => setActiveTab('actions')}
          className={`flex-1 py-2 text-sm font-medium transition-colors ${
            activeTab === 'actions'
              ? 'border-b-2 border-blue-600 text-blue-600'
              : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          Actions
          {pendingCount > 0 && (
            <span className="ml-1.5 bg-blue-600 text-white text-xs font-semibold rounded-full px-1.5 py-0.5">
              {pendingCount}
            </span>
          )}
        </button>
        <button
          onClick={() => setActiveTab('chat')}
          className={`flex-1 py-2 text-sm font-medium transition-colors ${
            activeTab === 'chat'
              ? 'border-b-2 border-blue-600 text-blue-600'
              : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          Chat
        </button>
      </div>

      {activeTab === 'actions' && (
        <>
          {aiUnavailable && (
            <div className="mx-4 mt-3 p-3 bg-orange-50 border border-orange-200 rounded text-xs text-orange-800">
              <strong>AI blocked by network filter.</strong> Action cards are unavailable on this network.
              The live transcript below is still being captured.
            </div>
          )}
          {quotaRetryAt && !aiUnavailable && (
            <div className="mx-4 mt-3 p-3 bg-yellow-50 border border-yellow-200 rounded text-xs text-yellow-800">
              <strong>Gemini quota limit reached.</strong> The extension will automatically retry
              at {new Date(quotaRetryAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.
              {' '}Use a personal Google account key in AI Studio, or switch to{' '}
              <strong>Gemini 2.0 Flash Lite</strong> in Settings for a more generous free tier.
            </div>
          )}
          <div className="flex-1 overflow-y-auto">
            <NudgeList nudges={nudges} />
            {aiUnavailable
              ? <TranscriptPanel lines={transcript} />
              : <ActionQueue actions={actions} onApprove={handleApprove} onDismiss={handleDismiss} />
            }
            {!aiUnavailable && transcript.length > 0 && (
              <TranscriptPanel lines={transcript} collapsed />
            )}
          </div>
        </>
      )}

      {activeTab === 'chat' && (
        <div className="flex-1 overflow-hidden">
          <ChatInterface />
        </div>
      )}

      {undoTarget && (
        <UndoToast
          actionTitle={undoTarget.actionTitle}
          wasClipboard={undoTarget.wasClipboard}
          onUndo={handleUndo}
          onDismiss={() => setUndoTarget(null)}
        />
      )}
    </div>
  );
}
