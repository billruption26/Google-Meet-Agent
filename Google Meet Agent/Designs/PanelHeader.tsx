import { Badge } from './ui/badge';
import { Activity, Ear } from 'lucide-react';

interface PanelHeaderProps {
  meetingTitle: string;
  isListenOnlyMode: boolean;
  activeActionsCount: number;
}

export function PanelHeader({ meetingTitle, isListenOnlyMode, activeActionsCount }: PanelHeaderProps) {
  return (
    <div className="sticky top-0 bg-white border-b border-gray-200 p-4 z-10">
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <h2 className="font-semibold text-base text-gray-900 truncate">Meet AI Agent</h2>
          <p className="text-xs text-gray-600 truncate mt-0.5">{meetingTitle}</p>
        </div>
        <div className="flex flex-col items-end gap-1.5">
          {isListenOnlyMode ? (
            <Badge variant="outline" className="bg-purple-50 border-purple-200 text-purple-700">
              <Ear className="w-3 h-3 mr-1" />
              Listen Only
            </Badge>
          ) : (
            <Badge variant="outline" className="bg-green-50 border-green-200 text-green-700">
              <Activity className="w-3 h-3 mr-1" />
              Active
            </Badge>
          )}
          {activeActionsCount > 0 && (
            <span className="text-xs text-gray-500">{activeActionsCount} pending</span>
          )}
        </div>
      </div>
    </div>
  );
}
