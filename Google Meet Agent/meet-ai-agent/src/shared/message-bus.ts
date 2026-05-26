import type { MessageEvent } from './types';

export function sendToBackground(event: MessageEvent): Promise<void> {
  // Swallow "Could not establish connection" — the service worker may be sleeping.
  // Chrome MV3 workers are ephemeral; the message is safely dropped when they're idle.
  return chrome.runtime.sendMessage(event).catch(() => {});
}

export function sendToTab(_tabId: number, event: MessageEvent): Promise<void> {
  // chrome.tabs.sendMessage only reaches content scripts, not extension pages (side panel).
  // Broadcast via runtime.sendMessage so the side panel's onMessage handler receives it.
  return chrome.runtime.sendMessage(event).catch(() => {});
}

export function onMessage(
  handler: (event: MessageEvent, sender: chrome.runtime.MessageSender) => void | Promise<unknown>
): void {
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    const result = handler(message as MessageEvent, sender);
    if (result instanceof Promise) {
      result.then(sendResponse);
      return true;
    }
  });
}
