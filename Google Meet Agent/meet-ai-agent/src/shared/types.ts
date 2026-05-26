export type ActionType =
  | 'CALENDAR_EVENT'
  | 'EMAIL'
  | 'SLACK_MESSAGE'
  | 'JIRA_TICKET'
  | 'LINEAR_ISSUE'
  | 'FOLLOW_UP'
  | 'REMINDER';

export type ActionStatus =
  | 'PENDING'
  | 'EDITING'
  | 'APPROVED'
  | 'EXECUTING'
  | 'DONE'
  | 'FAILED'
  | 'DISMISSED'
  | 'UNDONE';

export type NudgeType =
  | 'TIME_CHECK'
  | 'OFF_TOPIC'
  | 'MISSING_AGENDA_ITEM'
  | 'DECISION_NEEDED';

export type SentimentSignal = 'calm' | 'tense' | 'frustrated' | 'confused' | 'energized';

export interface Action {
  id: string;
  type: ActionType;
  title: string;
  triggerQuote: string;
  confidence: number;
  assignee: string | null;
  assigneeEmail: string | null;
  deadline: string | null;
  suggestedPayload: Record<string, unknown>;
  status: ActionStatus;
  createdAt: number;
  executionResult?: { resourceId: string; resourceUrl?: string; clipboardText?: string };
}

export interface Nudge {
  id: string;
  type: NudgeType;
  message: string;
  priority: 'low' | 'medium' | 'high';
}

export interface MeetingContext {
  meetingId: string;
  title: string;
  organizer: string;
  attendees: Attendee[];
  agenda: string;
  userEmail: string;
  userName: string;
  startTime: string;
}

export interface Attendee {
  name: string;
  email: string;
}

export interface CaptionFragment {
  speaker: string;
  text: string;
  timestamp: number;
}

export interface GeminiResponse {
  actions: GeminiAction[];
  nudges: GeminiNudge[];
  sentiment: GeminiSentiment;
}

export interface GeminiAction {
  id: string;
  type: ActionType;
  title: string;
  triggerQuote: string;
  confidence: number;
  assignee: string | null;
  assigneeEmail: string | null;
  deadline: string | null;
  suggestedPayload: Record<string, unknown>;
}

export interface GeminiNudge {
  type: NudgeType;
  message: string;
  priority: 'low' | 'medium' | 'high';
}

export interface GeminiSentiment {
  signal: SentimentSignal;
  listenOnlyRecommended: boolean;
  confidence: number;
}

// Message bus event types
export type MessageEvent =
  | { type: 'MEETING_STARTED'; payload: MeetingContext }
  | { type: 'MEETING_ENDED'; payload: { meetingId: string } }
  | { type: 'CAPTION_FRAGMENT'; payload: CaptionFragment }
  | { type: 'CAPTIONS_UNAVAILABLE' }
  | { type: 'OPEN_SIDE_PANEL' }
  | { type: 'ACTIONS_DETECTED'; payload: { actions: Action[]; nudges: Nudge[]; sentiment: GeminiSentiment } }
  | { type: 'ACTION_APPROVED'; payload: { actionId: string; editedPayload?: Record<string, unknown> } }
  | { type: 'ACTION_DISMISSED'; payload: { actionId: string } }
  | { type: 'ACTION_UNDO'; payload: { actionId: string } }
  | { type: 'ACTION_STATUS_UPDATE'; payload: { actionId: string; status: ActionStatus; executionResult?: Action['executionResult'] } }
  | { type: 'SET_LISTEN_ONLY'; payload: { value: boolean } }
  | { type: 'UNDO_AVAILABLE'; payload: { actionId: string; actionTitle: string } }
  | { type: 'GET_USER_INFO' }
  | { type: 'CAPTION_FRAGMENT_FORWARD'; payload: CaptionFragment }
  | { type: 'AI_UNAVAILABLE'; payload: { reason: string } }
  | { type: 'AI_QUOTA_EXCEEDED'; payload: { retryAfterMs: number } };
