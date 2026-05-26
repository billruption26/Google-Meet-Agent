import { Clipboard } from 'lucide-react';

export function IntegrationBanner() {
  return (
    <div className="mx-4 mt-3 p-3 bg-blue-50 border border-blue-200 rounded flex items-start gap-2">
      <Clipboard className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
      <p className="text-xs text-blue-800 leading-relaxed">
        <span className="font-medium">Integrations offline.</span> Approving an action will copy its
        details to your clipboard instead.
      </p>
    </div>
  );
}
