import { useState } from 'react';
import { Calendar, Mail, MessageSquare, CheckSquare, AlertCircle, Clock, Edit2, X, Check } from 'lucide-react';
import type { Action, ActionType } from '@/shared/types';

const actionIcons: Record<ActionType, React.ElementType> = {
  CALENDAR_EVENT: Calendar,
  EMAIL: Mail,
  SLACK_MESSAGE: MessageSquare,
  JIRA_TICKET: CheckSquare,
  LINEAR_ISSUE: CheckSquare,
  FOLLOW_UP: AlertCircle,
  REMINDER: Clock,
};

const actionLabels: Record<ActionType, string> = {
  CALENDAR_EVENT: 'Schedule Meeting',
  EMAIL: 'Create Draft Email',
  SLACK_MESSAGE: 'Send Slack Message',
  JIRA_TICKET: 'Create Jira Ticket',
  LINEAR_ISSUE: 'Create Linear Issue',
  FOLLOW_UP: 'Follow Up',
  REMINDER: 'Set Reminder',
};

interface ActionCardProps {
  action: Action;
  onApprove: (id: string, editedPayload?: Record<string, unknown>) => void;
  onDismiss: (id: string) => void;
}

export function ActionCard({ action, onApprove, onDismiss }: ActionCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editedPayload, setEditedPayload] = useState<Record<string, unknown>>(action.suggestedPayload);

  const Icon = actionIcons[action.type];
  const label = actionLabels[action.type];

  const confidenceColor =
    action.confidence >= 0.7 ? 'bg-green-500' : action.confidence >= 0.5 ? 'bg-yellow-500' : 'bg-gray-400';

  const handleApprove = () => onApprove(action.id, isEditing ? editedPayload : undefined);

  if (action.status === 'EXECUTING') {
    return (
      <div className="p-4 border-l-4 border-l-blue-500 bg-white shadow-sm rounded-lg opacity-60">
        <div className="flex items-center gap-2">
          <Icon className="w-4 h-4 text-blue-600 animate-pulse" />
          <span className="text-sm text-gray-600">Executing: {label}…</span>
        </div>
      </div>
    );
  }

  if (action.status === 'DONE') {
    return (
      <div className="p-4 border-l-4 border-l-green-500 bg-white shadow-sm rounded-lg opacity-60">
        <div className="flex items-center gap-2">
          <Check className="w-4 h-4 text-green-600" />
          <span className="text-sm text-gray-600">{label} — done</span>
        </div>
      </div>
    );
  }

  if (action.status === 'FAILED') {
    return (
      <div className="p-4 border-l-4 border-l-red-400 bg-white shadow-sm rounded-lg">
        <div className="flex items-center gap-2">
          <X className="w-4 h-4 text-red-500" />
          <span className="text-sm text-red-600">Failed: {label}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 space-y-3 border-l-4 border-l-blue-500 bg-white shadow-sm rounded-lg">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <Icon className="w-5 h-5 text-blue-600 shrink-0" />
          <span className="font-medium text-sm">{label}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className={`w-2 h-2 rounded-full ${confidenceColor}`} />
          <span className="text-xs text-gray-500 uppercase">
            {action.confidence >= 0.7 ? 'High' : action.confidence >= 0.5 ? 'Med' : 'Low'} Conf
          </span>
        </div>
      </div>

      {/* Trigger Quote */}
      <div className="bg-gray-50 p-2.5 rounded border-l-2 border-gray-300">
        <p className="text-sm text-gray-700 italic">"{action.triggerQuote}"</p>
      </div>

      {/* Details */}
      {!isEditing ? (
        <div className="space-y-1.5 text-sm">
          {action.assignee && (
            <div className="flex items-start gap-2">
              <span className="text-gray-500">▸ With:</span>
              <span className="text-gray-900">
                {action.assignee} {action.assigneeEmail && `(${action.assigneeEmail})`}
              </span>
            </div>
          )}
          {action.deadline && (
            <div className="flex items-start gap-2">
              <span className="text-gray-500">▸ Time:</span>
              <span className="text-gray-900">{action.deadline}</span>
            </div>
          )}
          {action.suggestedPayload.duration && (
            <div className="flex items-start gap-2">
              <span className="text-gray-500">▸ Duration:</span>
              <span className="text-gray-900">{String(action.suggestedPayload.duration)}</span>
            </div>
          )}
          {action.suggestedPayload.subject && (
            <div className="flex items-start gap-2">
              <span className="text-gray-500">▸ Subject:</span>
              <span className="text-gray-900">{String(action.suggestedPayload.subject)}</span>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {action.assigneeEmail && (
            <div>
              <label className="text-xs text-gray-600 mb-1 block">Recipient</label>
              <input
                value={String(editedPayload.recipient ?? action.assigneeEmail)}
                onChange={(e) => setEditedPayload({ ...editedPayload, recipient: e.target.value })}
                className="w-full text-sm border border-gray-300 rounded px-2 py-1.5"
              />
            </div>
          )}
          {action.deadline && (
            <div>
              <label className="text-xs text-gray-600 mb-1 block">Time</label>
              <input
                value={String(editedPayload.time ?? action.deadline)}
                onChange={(e) => setEditedPayload({ ...editedPayload, time: e.target.value })}
                className="w-full text-sm border border-gray-300 rounded px-2 py-1.5"
              />
            </div>
          )}
          {action.suggestedPayload.subject && (
            <div>
              <label className="text-xs text-gray-600 mb-1 block">Subject</label>
              <input
                value={String(editedPayload.subject ?? action.suggestedPayload.subject)}
                onChange={(e) => setEditedPayload({ ...editedPayload, subject: e.target.value })}
                className="w-full text-sm border border-gray-300 rounded px-2 py-1.5"
              />
            </div>
          )}
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center gap-2 pt-1">
        {!isEditing ? (
          <>
            <button
              onClick={handleApprove}
              className="flex-1 text-sm bg-blue-600 text-white rounded px-3 py-1.5 hover:bg-blue-700 font-medium"
            >
              Approve
            </button>
            <button
              onClick={() => setIsEditing(true)}
              className="flex-1 text-sm border border-gray-300 rounded px-3 py-1.5 hover:bg-gray-50 flex items-center justify-center gap-1"
            >
              <Edit2 className="w-3.5 h-3.5" />
              Edit
            </button>
            <button
              onClick={() => onDismiss(action.id)}
              className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded"
            >
              <X className="w-4 h-4" />
            </button>
          </>
        ) : (
          <>
            <button
              onClick={handleApprove}
              className="flex-1 text-sm bg-blue-600 text-white rounded px-3 py-1.5 hover:bg-blue-700 font-medium flex items-center justify-center gap-1"
            >
              <Check className="w-3.5 h-3.5" />
              Save & Approve
            </button>
            <button
              onClick={() => setIsEditing(false)}
              className="text-sm border border-gray-300 rounded px-3 py-1.5 hover:bg-gray-50"
            >
              Cancel
            </button>
          </>
        )}
      </div>
    </div>
  );
}
