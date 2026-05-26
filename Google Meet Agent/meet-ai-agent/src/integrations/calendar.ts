import { authorizedFetch } from './auth/identity';
import type { Action } from '@/shared/types';

const BASE = 'https://www.googleapis.com/calendar/v3';

interface CalendarResult {
  resourceId: string;
  resourceUrl: string;
}

export async function createCalendarEvent(action: Action): Promise<CalendarResult> {
  const payload = action.suggestedPayload as {
    summary?: string;
    attendeeEmails?: string[];
    startDateTime?: string;
    endDateTime?: string;
    duration?: string;
  };

  const summary = payload.summary ?? action.title;
  const start = payload.startDateTime ?? new Date(Date.now() + 86400000).toISOString();
  const end = payload.endDateTime ?? new Date(Date.now() + 86400000 + 1800000).toISOString();

  const attendees = (payload.attendeeEmails ?? [])
    .filter(Boolean)
    .map((email: string) => ({ email }));

  if (action.assigneeEmail) {
    attendees.push({ email: action.assigneeEmail });
  }

  const body = {
    summary,
    start: { dateTime: start },
    end: { dateTime: end },
    attendees,
    description: `Action item from Google Meet AI Agent\nTrigger: "${action.triggerQuote}"`,
  };

  const response = await authorizedFetch(`${BASE}/calendars/primary/events`, {
    method: 'POST',
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`Calendar API error ${response.status}: ${err}`);
  }

  const data = await response.json();
  return { resourceId: data.id, resourceUrl: data.htmlLink ?? '' };
}

export async function deleteCalendarEvent(eventId: string): Promise<void> {
  const response = await authorizedFetch(`${BASE}/calendars/primary/events/${eventId}`, {
    method: 'DELETE',
  });
  if (!response.ok && response.status !== 404) {
    const err = await response.text();
    throw new Error(`Calendar delete error ${response.status}: ${err}`);
  }
}
