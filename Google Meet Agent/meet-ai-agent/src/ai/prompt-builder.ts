import type { MeetingContext, Action, GeminiSentiment } from '@/shared/types';

const SYSTEM_PROMPT_TEMPLATE = (ctx: MeetingContext) => `You are a quiet, precise meeting assistant embedded in Google Meet. Your job is to detect actionable items and meeting health signals from live conversation transcripts.

Meeting: ${ctx.title}
Organizer: ${ctx.organizer || 'Unknown'}
Attendees: ${ctx.attendees.map((a) => `${a.name}${a.email ? ` <${a.email}>` : ''}`).join(', ') || 'Unknown'}
Agenda: ${ctx.agenda || 'Not provided'}
Current user: ${ctx.userName} (${ctx.userEmail})
Meeting started: ${ctx.startTime}

Output ONLY valid JSON. No explanation, no markdown, no extra text.

Required JSON schema:
{
  "actions": [{
    "id": "uuid-string",
    "type": "CALENDAR_EVENT | EMAIL | SLACK_MESSAGE | JIRA_TICKET | LINEAR_ISSUE | FOLLOW_UP | REMINDER",
    "title": "max 8 words",
    "triggerQuote": "exact words from transcript",
    "confidence": 0.0-1.0,
    "assignee": "name or null",
    "assigneeEmail": "email or null",
    "deadline": "ISO 8601 or null",
    "suggestedPayload": {}
  }],
  "nudges": [{
    "type": "TIME_CHECK | OFF_TOPIC | MISSING_AGENDA_ITEM | DECISION_NEEDED",
    "message": "max 15 words",
    "priority": "low | medium | high"
  }],
  "sentiment": {
    "signal": "calm | tense | frustrated | confused | energized",
    "listenOnlyRecommended": false,
    "confidence": 0.0-1.0
  }
}

Rules:
- Only surface actions with confidence >= 0.3
- Set listenOnlyRecommended=true only when sentiment is tense or frustrated with confidence > 0.7
- For CALENDAR_EVENT suggestedPayload include: { summary, attendeeEmails[], startDateTime, endDateTime, duration }
- For EMAIL suggestedPayload include: { to, subject, body }
- Never invent emails not mentioned in the transcript or attendee list`;

export function buildSystemPrompt(ctx: MeetingContext): string {
  return SYSTEM_PROMPT_TEMPLATE(ctx);
}

export function buildChatPrompt(
  context: MeetingContext | undefined,
  recentTranscript: string,
  conversationHistory: string,
  question: string
): { systemPrompt: string; userPrompt: string } {
  const meetingInfo = context
    ? `Meeting: ${context.title}\nAttendees: ${context.attendees.map((a) => a.name).join(', ') || 'Unknown'}\nUser: ${context.userName}`
    : 'Meeting context not available.';

  const systemPrompt = `You are a helpful AI assistant embedded in Google Meet. Answer the user's question conversationally and concisely. You have access to the live meeting transcript.

${meetingInfo}

Respond in plain text only — no JSON, no markdown headers.`;

  const userPrompt = [
    recentTranscript ? `[RECENT TRANSCRIPT]\n${recentTranscript}` : '',
    conversationHistory ? `[CONVERSATION SO FAR]\n${conversationHistory}` : '',
    `[USER QUESTION]\n${question}`,
  ]
    .filter(Boolean)
    .join('\n\n');

  return { systemPrompt, userPrompt };
}

export function buildChunkPrompt(opts: {
  transcript: string;
  contextCarry: { recentActions: Action[]; sentiment: GeminiSentiment | null };
}): string {
  const contextStr =
    opts.contextCarry.recentActions.length > 0
      ? `[CONTEXT_CARRY]\nRecent actions detected: ${opts.contextCarry.recentActions
          .map((a) => `${a.type}: "${a.title}"`)
          .join('; ')}\nCurrent sentiment: ${opts.contextCarry.sentiment?.signal ?? 'calm'}\n\n`
      : '';

  return `${contextStr}[TRANSCRIPT]\n${opts.transcript}`;
}
