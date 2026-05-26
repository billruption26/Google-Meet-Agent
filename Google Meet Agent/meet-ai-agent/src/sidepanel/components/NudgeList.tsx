import type { Nudge } from '@/shared/types';
import { NudgeCard } from './NudgeCard';

interface NudgeListProps {
  nudges: Nudge[];
}

export function NudgeList({ nudges }: NudgeListProps) {
  if (nudges.length === 0) return null;

  return (
    <div className="px-4 pb-2 space-y-2">
      {nudges.map((nudge) => (
        <NudgeCard key={nudge.id} nudge={nudge} />
      ))}
    </div>
  );
}
