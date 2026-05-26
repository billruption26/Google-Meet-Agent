import { useEffect, useRef, useState } from 'react';
import type { CaptionFragment } from '@/shared/types';

interface Props {
  lines: CaptionFragment[];
  collapsed?: boolean;
}

export function TranscriptPanel({ lines, collapsed = false }: Props) {
  const bottomRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(!collapsed);

  useEffect(() => {
    if (open) bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [lines, open]);

  return (
    <div className="mx-4 mt-3 border border-gray-200 rounded overflow-hidden">
      <button
        className="w-full flex items-center justify-between px-3 py-2 bg-gray-100 text-xs font-medium text-gray-600 hover:bg-gray-200"
        onClick={() => setOpen((v) => !v)}
      >
        <span>Live Transcript ({lines.length} lines)</span>
        <span>{open ? '▲' : '▼'}</span>
      </button>

      {open && (
        <div className="max-h-64 overflow-y-auto bg-white p-2 space-y-1">
          {lines.length === 0 ? (
            <p className="text-xs text-gray-400 italic px-1">Waiting for captions…</p>
          ) : (
            lines.map((line, i) => (
              <div key={i} className="text-xs leading-relaxed">
                <span className="font-semibold text-gray-700">{line.speaker}: </span>
                <span className="text-gray-600">{line.text}</span>
              </div>
            ))
          )}
          <div ref={bottomRef} />
        </div>
      )}
    </div>
  );
}
