import { Clock, AlertTriangle, ListChecks, HelpCircle } from 'lucide-react';
import { Alert } from './ui/alert';

type NudgeType = 'TIME_CHECK' | 'OFF_TOPIC' | 'MISSING_AGENDA_ITEM' | 'DECISION_NEEDED';
type NudgePriority = 'low' | 'medium' | 'high';

interface Nudge {
  type: NudgeType;
  message: string;
  priority: NudgePriority;
}

interface NudgeCardProps {
  nudge: Nudge;
}

const nudgeIcons: Record<NudgeType, any> = {
  TIME_CHECK: Clock,
  OFF_TOPIC: AlertTriangle,
  MISSING_AGENDA_ITEM: ListChecks,
  DECISION_NEEDED: HelpCircle,
};

const nudgeColors: Record<NudgePriority, string> = {
  low: 'border-blue-200 bg-blue-50',
  medium: 'border-yellow-200 bg-yellow-50',
  high: 'border-orange-200 bg-orange-50',
};

export function NudgeCard({ nudge }: NudgeCardProps) {
  const Icon = nudgeIcons[nudge.type];
  const colorClass = nudgeColors[nudge.priority];

  return (
    <Alert className={`${colorClass} border-l-4 py-2.5 px-3`}>
      <div className="flex items-center gap-2.5">
        <Icon className="w-4 h-4 shrink-0 text-gray-600" />
        <p className="text-sm text-gray-700">{nudge.message}</p>
      </div>
    </Alert>
  );
}
