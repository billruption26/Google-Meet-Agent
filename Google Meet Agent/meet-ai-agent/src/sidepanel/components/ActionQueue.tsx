import { CONFIDENCE_PARKING_LOT_THRESHOLD } from '@/shared/constants';
import type { Action } from '@/shared/types';
import { ActionCard } from './ActionCard';

interface ActionQueueProps {
  actions: Action[];
  onApprove: (id: string, editedPayload?: Record<string, unknown>) => void;
  onDismiss: (id: string) => void;
}

const ACTIVE_STATUSES = new Set(['PENDING', 'EDITING', 'EXECUTING', 'FAILED']);

export function ActionQueue({ actions, onApprove, onDismiss }: ActionQueueProps) {
  const visible = actions.filter((a) => ACTIVE_STATUSES.has(a.status));
  const active = visible.filter((a) => a.confidence >= CONFIDENCE_PARKING_LOT_THRESHOLD);
  const parking = visible.filter((a) => a.confidence < CONFIDENCE_PARKING_LOT_THRESHOLD);

  if (visible.length === 0) {
    return (
      <div className="p-6 text-center text-gray-400 text-sm">
        Listening for action items…
      </div>
    );
  }

  return (
    <div className="space-y-3 p-4">
      {active.map((action) => (
        <ActionCard key={action.id} action={action} onApprove={onApprove} onDismiss={onDismiss} />
      ))}

      {parking.length > 0 && (
        <details className="mt-4">
          <summary className="text-xs text-gray-400 cursor-pointer select-none hover:text-gray-600">
            Parking lot ({parking.length} low-confidence)
          </summary>
          <div className="space-y-3 mt-2 opacity-60">
            {parking.map((action) => (
              <ActionCard key={action.id} action={action} onApprove={onApprove} onDismiss={onDismiss} />
            ))}
          </div>
        </details>
      )}
    </div>
  );
}
