import { useEffect, useState } from 'react';
import { Undo2, X } from 'lucide-react';

interface UndoToastProps {
  actionTitle: string;
  wasClipboard?: boolean;
  onUndo: () => void;
  onDismiss: () => void;
}

export function UndoToast({ actionTitle, wasClipboard, onUndo, onDismiss }: UndoToastProps) {
  const [countdown, setCountdown] = useState(5);

  useEffect(() => {
    if (countdown === 0) {
      onDismiss();
      return;
    }
    const timer = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown, onDismiss]);

  const handleUndo = () => {
    onUndo();
    onDismiss();
  };

  return (
    <div className="fixed bottom-4 right-4 left-4 bg-gray-900 text-white rounded-lg shadow-xl p-4 flex items-center gap-3 z-50">
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium mb-0.5">
          {wasClipboard ? 'Copied to clipboard' : 'Action completed'}
        </p>
        <p className="text-xs text-gray-300 truncate">{actionTitle}</p>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <button
          onClick={handleUndo}
          className="flex items-center gap-1 text-xs px-2.5 py-1.5 border border-white/20 rounded hover:bg-white/10"
        >
          <Undo2 className="w-3.5 h-3.5" />
          Undo ({countdown}s)
        </button>
        <button onClick={onDismiss} className="p-1 hover:bg-white/10 rounded">
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
