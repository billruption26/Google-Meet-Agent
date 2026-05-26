import { Activity, Ear, Settings } from 'lucide-react';

interface PanelHeaderProps {
  meetingTitle: string;
  isListenOnlyMode: boolean;
  activeActionsCount: number;
  onSettingsClick: () => void;
}

export function PanelHeader({ meetingTitle, isListenOnlyMode, activeActionsCount, onSettingsClick }: PanelHeaderProps) {
  return (
    <div className="sticky top-0 bg-white border-b border-gray-200 p-4 z-10">
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <h2 className="font-semibold text-base text-gray-900 truncate">Meet AI Agent</h2>
          <p className="text-xs text-gray-600 truncate mt-0.5">{meetingTitle}</p>
        </div>
        <div className="flex flex-col items-end gap-1.5">
          {isListenOnlyMode ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs border bg-purple-50 border-purple-200 text-purple-700">
              <Ear className="w-3 h-3" />
              Listen Only
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs border bg-green-50 border-green-200 text-green-700">
              <Activity className="w-3 h-3" />
              Active
            </span>
          )}
          {activeActionsCount > 0 && (
            <span className="text-xs text-gray-500">{activeActionsCount} pending</span>
          )}
        </div>
        <button
          onClick={onSettingsClick}
          className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded mt-0.5"
          title="Settings"
        >
          <Settings className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
