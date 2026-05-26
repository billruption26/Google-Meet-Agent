import { create } from 'zustand';
import type { Action, Nudge, SentimentSignal, ActionStatus, GeminiSentiment, CaptionFragment } from '@/shared/types';

function prioritySort(actions: Action[]): Action[] {
  return [...actions].sort((a, b) => {
    // 1. Has deadline first
    const aHasDeadline = a.deadline ? 0 : 1;
    const bHasDeadline = b.deadline ? 0 : 1;
    if (aHasDeadline !== bHasDeadline) return aHasDeadline - bHasDeadline;
    // 2. Higher confidence first
    if (b.confidence !== a.confidence) return b.confidence - a.confidence;
    // 3. Earlier arrival first
    return a.createdAt - b.createdAt;
  });
}

const MAX_TRANSCRIPT_LINES = 200;

interface ActionStore {
  actions: Action[];
  nudges: Nudge[];
  sentiment: SentimentSignal;
  listenOnlyMode: boolean;
  undoTarget: { actionId: string; actionTitle: string; wasClipboard?: boolean } | null;
  meetingTitle: string;
  transcript: CaptionFragment[];
  aiUnavailable: boolean;
  quotaRetryAt: number | null;
  addActions: (actions: Action[], nudges: Nudge[], sentiment: GeminiSentiment) => void;
  updateStatus: (actionId: string, status: ActionStatus, executionResult?: Action['executionResult']) => void;
  editAction: (actionId: string, patch: Partial<Action>) => void;
  setListenOnly: (value: boolean) => void;
  setUndoTarget: (target: { actionId: string; actionTitle: string; wasClipboard?: boolean } | null) => void;
  setMeetingTitle: (title: string) => void;
  addTranscriptLine: (fragment: CaptionFragment) => void;
  setAiUnavailable: () => void;
  setQuotaRetryAt: (retryAt: number) => void;
  reset: () => void;
}

export const useActionStore = create<ActionStore>((set) => ({
  actions: [],
  nudges: [],
  sentiment: 'calm',
  listenOnlyMode: false,
  undoTarget: null,
  meetingTitle: 'Google Meet',
  transcript: [],
  aiUnavailable: false,
  quotaRetryAt: null,

  addActions: (newActions, newNudges, sentiment) =>
    set((state) => ({
      actions: prioritySort([
        ...state.actions,
        ...newActions.filter((a) => !state.actions.find((e) => e.id === a.id)),
      ]),
      nudges: [...state.nudges, ...newNudges].slice(-5),
      sentiment: sentiment.signal,
      listenOnlyMode: sentiment.listenOnlyRecommended ? true : state.listenOnlyMode,
    })),

  updateStatus: (actionId, status, executionResult) =>
    set((state) => ({
      actions: state.actions.map((a) =>
        a.id === actionId ? { ...a, status, ...(executionResult ? { executionResult } : {}) } : a
      ),
    })),

  editAction: (actionId, patch) =>
    set((state) => ({
      actions: state.actions.map((a) => (a.id === actionId ? { ...a, ...patch } : a)),
    })),

  setListenOnly: (value) => set({ listenOnlyMode: value }),
  setUndoTarget: (target) => set({ undoTarget: target }),
  setMeetingTitle: (title) => set({ meetingTitle: title }),
  addTranscriptLine: (fragment) =>
    set((state) => ({
      transcript: [...state.transcript, fragment].slice(-MAX_TRANSCRIPT_LINES),
    })),
  setAiUnavailable: () => set({ aiUnavailable: true }),
  setQuotaRetryAt: (retryAt) => set({ quotaRetryAt: retryAt }),
  reset: () =>
    set({ actions: [], nudges: [], sentiment: 'calm', listenOnlyMode: false, undoTarget: null, transcript: [], aiUnavailable: false, quotaRetryAt: null }),
}));
