import { authorizedFetch } from './auth/identity';
import { buildRfc2822Message } from '@/shared/utils';
import type { Action } from '@/shared/types';

const BASE = 'https://www.googleapis.com/gmail/v1/users/me';

interface GmailResult {
  resourceId: string;
  resourceUrl: string;
}

export async function createGmailDraft(action: Action): Promise<GmailResult> {
  const payload = action.suggestedPayload as {
    to?: string;
    subject?: string;
    body?: string;
  };

  const to = payload.to ?? action.assigneeEmail ?? '';
  const subject = payload.subject ?? action.title;
  const body = payload.body ?? `Follow-up from meeting.\n\nTrigger: "${action.triggerQuote}"`;

  const raw = buildRfc2822Message({ to, subject, body });

  const response = await authorizedFetch(`${BASE}/drafts`, {
    method: 'POST',
    body: JSON.stringify({ message: { raw } }),
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`Gmail API error ${response.status}: ${err}`);
  }

  const data = await response.json();
  return {
    resourceId: data.id,
    resourceUrl: `https://mail.google.com/mail/u/0/#drafts/${data.id}`,
  };
}

export async function deleteGmailDraft(draftId: string): Promise<void> {
  const response = await authorizedFetch(`${BASE}/drafts/${draftId}`, {
    method: 'DELETE',
  });
  if (!response.ok && response.status !== 404) {
    const err = await response.text();
    throw new Error(`Gmail delete error ${response.status}: ${err}`);
  }
}
