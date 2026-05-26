import { Clock, AlertTriangle, ListChecks, HelpCircle } from 'lucide-react';
import type { Nudge, NudgeType } from '@/shared/types';

const nudgeIcons: Record<NudgeType, React.ElementType> = {
  TIME_CHECK: Clock,
  OFF_TOPIC: AlertTriangle,
  MISSING_AGENDA_ITEM: ListChecks,
  DECISION_NEEDED: HelpCircle,
};

const nudgeColors: Record<'low' | 'medium' | 'high', string> = {
  low: 'border-blue-200 bg-blue-50',
  medium: 'border-yellow-200 bg-yellow-50',
  high: 'border-orange-200 bg-orange-50',
};

interface NudgeCardProps {
  nudge: Nudge;
}

export function NudgeCard({ nudge }: NudgeCardProps) {
  const Icon = nudgeIcons[nudge.type];
  const colorClass = nudgeColors[nudge.priority];

  return (
    <div className={`${colorClass} border-l-4 py-2.5 px-3 rounded-r`}>
      <div className="flex items-center gap-2.5">
        <Icon className="w-4 h-4 shrink-0 text-gray-600" />
        <p className="text-sm text-gray-700">{nudge.message}</p>
      </div>
    </div>
  );
}
