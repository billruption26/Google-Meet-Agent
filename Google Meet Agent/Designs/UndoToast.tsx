import { useEffect, useState } from 'react';
import { Undo2, X } from 'lucide-react';
import { Button } from './ui/button';

interface UndoToastProps {
  actionTitle: string;
  onUndo: () => void;
  onDismiss: () => void;
}

export function UndoToast({ actionTitle, onUndo, onDismiss }: UndoToastProps) {
  const [countdown, setCountdown] = useState(5);

  useEffect(() => {
    if (countdown === 0) {
      onDismiss();
      return;
    }

    const timer = setTimeout(() => {
      setCountdown(countdown - 1);
    }, 1000);

    return () => clearTimeout(timer);
  }, [countdown, onDismiss]);

  const handleUndo = () => {
    onUndo();
    onDismiss();
  };

  return (
    <div className="fixed bottom-4 right-4 bg-gray-900 text-white rounded-lg shadow-xl p-4 flex items-center gap-4 min-w-[320px] animate-in slide-in-from-bottom-5">
      <div className="flex-1">
        <p className="text-sm font-medium mb-0.5">Action completed</p>
        <p className="text-xs text-gray-300">{actionTitle}</p>
      </div>
      <div className="flex items-center gap-2">
        <Button onClick={handleUndo} size="sm" variant="outline" className="bg-transparent border-white/20 hover:bg-white/10 text-white">
          <Undo2 className="w-3.5 h-3.5 mr-1.5" />
          Undo ({countdown}s)
        </Button>
        <Button onClick={onDismiss} size="sm" variant="ghost" className="text-white hover:bg-white/10">
          <X className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
}
