import { createCalendarEvent, deleteCalendarEvent } from './calendar';
import { createGmailDraft, deleteGmailDraft } from './gmail';
import { AuthNotConfiguredError } from './auth/identity';
import type { Action } from '@/shared/types';

// In-memory map of actionId → executionResult for undo
const executionResults = new Map<string, { resourceId: string; resourceUrl?: string; type: string }>();

// Pending action store (populated when ACTION_APPROVED received)
const pendingActions = new Map<string, Action>();

export function registerAction(action: Action): void {
  pendingActions.set(action.id, action);
}

export async function routeAction(
  actionId: string,
  editedPayload?: Record<string, unknown>,
  undo = false
): Promise<{ resourceId: string; resourceUrl?: string; clipboardText?: string }> {
  if (undo) {
    const result = executionResults.get(actionId);
    // Clipboard fallback actions have nothing to undo remotely
    if (!result || result.resourceId === 'clipboard') return { resourceId: '' };
    await undoAction(result.type, result.resourceId);
    executionResults.delete(actionId);
    return { resourceId: '' };
  }

  const action = pendingActions.get(actionId);
  if (!action) throw new Error(`Action ${actionId} not found`);

  const resolved: Action = editedPayload
    ? { ...action, suggestedPayload: { ...action.suggestedPayload, ...editedPayload } }
    : action;

  let result: { resourceId: string; resourceUrl?: string; clipboardText?: string };

  try {
    switch (action.type) {
      case 'CALENDAR_EVENT':
        result = await createCalendarEvent(resolved);
        break;
      case 'EMAIL':
        result = await createGmailDraft(resolved);
        break;
      default:
        result = { resourceId: 'deferred', resourceUrl: '' };
    }
  } catch (err) {
    if (err instanceof AuthNotConfiguredError) {
      result = { resourceId: 'clipboard', clipboardText: formatForClipboard(resolved) };
    } else {
      throw err;
    }
  }

  executionResults.set(actionId, { ...result, type: action.type });
  pendingActions.delete(actionId);
  return result;
}

function formatForClipboard(action: Action): string {
  const lines: string[] = [];
  const typeLabels: Record<string, string> = {
    CALENDAR_EVENT: '📅 Schedule Meeting',
    EMAIL: '✉️ Draft Email',
    FOLLOW_UP: '🔔 Follow Up',
    REMINDER: '⏰ Reminder',
    JIRA_TICKET: '🎫 Jira Ticket',
    LINEAR_ISSUE: '📋 Linear Issue',
    SLACK_MESSAGE: '💬 Slack Message',
  };
  lines.push(typeLabels[action.type] ?? action.type);
  lines.push(`Title: ${action.title}`);
  if (action.assignee) lines.push(`With: ${action.assignee}${action.assigneeEmail ? ` <${action.assigneeEmail}>` : ''}`);
  if (action.deadline) lines.push(`Time: ${action.deadline}`);
  const p = action.suggestedPayload;
  if (p.duration) lines.push(`Duration: ${p.duration}`);
  if (p.subject) lines.push(`Subject: ${p.subject}`);
  if (p.body) lines.push(`Body: ${p.body}`);
  lines.push(`Trigger: "${action.triggerQuote}"`);
  return lines.join('\n');
}

async function undoAction(type: string, resourceId: string): Promise<void> {
  switch (type) {
    case 'CALENDAR_EVENT':
      await deleteCalendarEvent(resourceId);
      break;
    case 'EMAIL':
      await deleteGmailDraft(resourceId);
      break;
  }
}
