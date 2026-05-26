import { STORAGE_KEYS } from '@/shared/constants';
import type { Action } from '@/shared/types';

export async function cacheAction(action: Action): Promise<void> {
  const stored = await chrome.storage.local.get('cachedActions');
  const actions: Action[] = stored.cachedActions ?? [];
  const updated = [...actions.filter((a) => a.id !== action.id), action].slice(-100);
  await chrome.storage.local.set({ cachedActions: updated });
}

export async function getCachedActions(): Promise<Action[]> {
  const stored = await chrome.storage.local.get('cachedActions');
  return stored.cachedActions ?? [];
}
