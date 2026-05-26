import { useState } from 'react';
import { Calendar, Mail, MessageSquare, CheckSquare, AlertCircle, Clock, Edit2, X, Check } from 'lucide-react';
import { Card } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Textarea } from './ui/textarea';
import { Input } from './ui/input';

export type ActionType = 'CALENDAR_EVENT' | 'EMAIL' | 'SLACK_MESSAGE' | 'JIRA_TICKET' | 'LINEAR_ISSUE' | 'FOLLOW_UP' | 'REMINDER';
export type ActionStatus = 'PENDING' | 'EDITING' | 'APPROVED' | 'EXECUTING' | 'DONE' | 'FAILED';

export interface Action {
  id: string;
  type: ActionType;
  title: string;
  triggerQuote: string;
  confidence: number;
  assignee?: string;
  assigneeEmail?: string;
  deadline?: string;
  suggestedPayload: Record<string, any>;
  status: ActionStatus;
}

interface ActionCardProps {
  action: Action;
  onApprove: (id: string, editedPayload?: Record<string, any>) => void;
  onDismiss: (id: string) => void;
}

const actionIcons: Record<ActionType, any> = {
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

export function ActionCard({ action, onApprove, onDismiss }: ActionCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editedPayload, setEditedPayload] = useState(action.suggestedPayload);

  const Icon = actionIcons[action.type];
  const label = actionLabels[action.type];

  const confidenceColor = action.confidence >= 0.7 ? 'bg-green-500' : action.confidence >= 0.5 ? 'bg-yellow-500' : 'bg-gray-400';

  const handleApprove = () => {
    onApprove(action.id, isEditing ? editedPayload : undefined);
  };

  return (
    <Card className="p-4 space-y-3 border-l-4 border-l-blue-500 bg-white shadow-sm">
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
              <span className="text-gray-900">{action.suggestedPayload.duration}</span>
            </div>
          )}
          {action.suggestedPayload.subject && (
            <div className="flex items-start gap-2">
              <span className="text-gray-500">▸ Subject:</span>
              <span className="text-gray-900">{action.suggestedPayload.subject}</span>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {action.assigneeEmail && (
            <div>
              <label className="text-xs text-gray-600 mb-1 block">Recipient</label>
              <Input
                value={editedPayload.recipient || action.assigneeEmail}
                onChange={(e) => setEditedPayload({ ...editedPayload, recipient: e.target.value })}
                className="text-sm"
              />
            </div>
          )}
          {action.deadline && (
            <div>
              <label className="text-xs text-gray-600 mb-1 block">Time</label>
              <Input
                value={editedPayload.time || action.deadline}
                onChange={(e) => setEditedPayload({ ...editedPayload, time: e.target.value })}
                className="text-sm"
              />
            </div>
          )}
          {action.suggestedPayload.subject && (
            <div>
              <label className="text-xs text-gray-600 mb-1 block">Subject</label>
              <Input
                value={editedPayload.subject || action.suggestedPayload.subject}
                onChange={(e) => setEditedPayload({ ...editedPayload, subject: e.target.value })}
                className="text-sm"
              />
            </div>
          )}
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center gap-2 pt-1">
        {!isEditing ? (
          <>
            <Button onClick={handleApprove} size="sm" className="flex-1">
              Approve
            </Button>
            <Button onClick={() => setIsEditing(true)} size="sm" variant="outline" className="flex-1">
              <Edit2 className="w-3.5 h-3.5 mr-1.5" />
              Edit
            </Button>
            <Button onClick={() => onDismiss(action.id)} size="sm" variant="ghost">
              <X className="w-4 h-4" />
            </Button>
          </>
        ) : (
          <>
            <Button onClick={handleApprove} size="sm" className="flex-1">
              <Check className="w-3.5 h-3.5 mr-1.5" />
              Save & Approve
            </Button>
            <Button onClick={() => setIsEditing(false)} size="sm" variant="outline">
              Cancel
            </Button>
          </>
        )}
      </div>
    </Card>
  );
}
