import { sendToBackground } from '@/shared/message-bus';
import { CAPTIONS_TIMEOUT_MS, CAPTIONS_INITIAL_TIMEOUT_MS } from '@/shared/constants';
import type { CaptionFragment } from '@/shared/types';

let scraper: MutationObserver | null = null;
let pollTimer: ReturnType<typeof setInterval> | null = null;
let noCaptionstimer: ReturnType<typeof setTimeout> | null = null;
let lastCaptionTime = Date.now();
let lastEmittedText = '';
let receivedFirstCaption = false;

// Known selectors for Meet's live-captions container, in priority order.
// If the first doesn't match, we fall through to the next. The polling loop
// uses these same selectors so both paths stay in sync.
const LIVE_REGION_SELECTORS = [
  '[jsname="tgaKEf"]',
  '[aria-live="polite"]',
  '[aria-live="assertive"]',
];

function extractFromElement(el: Element): CaptionFragment | null {
  const timestamp = Date.now();

  // Walk UP first — for characterData mutations, the node is a text element's
  // parent, so the aria-live container is an ancestor, not a descendant.
  const ariaContainer =
    el.closest('[jsname="tgaKEf"]') ||
    el.closest('[aria-live="polite"]') ||
    el.closest('[aria-live="assertive"]');

  if (ariaContainer) {
    const currentLine = ariaContainer.lastElementChild ?? ariaContainer;
    const text = currentLine.textContent?.trim();
    if (!text) return null;
    let speaker = 'Unknown';
    if (currentLine.children.length >= 2) {
      const candidate = currentLine.firstElementChild?.textContent?.trim();
      if (candidate && candidate.length < 60) speaker = candidate;
    }
    return { speaker, text, timestamp };
  }

  // Walk DOWN — for addedNodes mutations where the node is a container
  for (const selector of LIVE_REGION_SELECTORS) {
    const found = el.matches(selector) ? el : el.querySelector(selector);
    if (found?.textContent?.trim()) {
      const text = found.textContent.trim();
      const speakerEl = found.previousElementSibling;
      return {
        speaker: speakerEl?.textContent?.trim() || 'Unknown',
        text,
        timestamp,
      };
    }
  }

  // Data-attribute fallback
  const msgEl = el.querySelector('[data-message-text]');
  if (msgEl) {
    const senderEl = el.querySelector('[data-sender-name]');
    return {
      speaker: senderEl?.textContent?.trim() || 'Unknown',
      text: msgEl.getAttribute('data-message-text') || msgEl.textContent?.trim() || '',
      timestamp,
    };
  }

  return null;
}

// Polls the DOM directly every 1.5 s as a belt-and-suspenders fallback.
// If Meet updates captions via an approach the MutationObserver misses (e.g.
// a framework rewrite rather than a text-node mutation), polling still catches it.
function startPolling(): void {
  pollTimer = setInterval(() => {
    for (const selector of LIVE_REGION_SELECTORS) {
      const el = document.querySelector(selector);
      if (!el) continue;
      const text = el.textContent?.trim();
      if (!text) continue;

      // Reset the no-captions timer whenever ANY text is visible — even unchanged text
      // means captions are live. This prevents the timer from firing just because speech
      // has paused but the last caption sentence is still on screen.
      scheduleNoCapitonsCheck(CAPTIONS_TIMEOUT_MS);

      if (text === lastEmittedText) break; // same text: timer reset above, skip fragment

      // Diagnostic: log the first time we find a live region via polling
      if (!receivedFirstCaption) {
        console.log('[MeetAI] Poll found live region:', selector, 'text:', text.slice(0, 60));
      }

      const fragment = extractFromElement(el as Element);
      if (fragment?.text) handleFragment(fragment);
      break;
    }
  }, 1500);
}

function scheduleNoCapitonsCheck(delayMs: number): void {
  if (noCaptionstimer) clearTimeout(noCaptionstimer);
  noCaptionstimer = setTimeout(async () => {
    await sendToBackground({ type: 'CAPTIONS_UNAVAILABLE' });
  }, delayMs);
}

function handleFragment(fragment: CaptionFragment): void {
  if (fragment.text === lastEmittedText) return;
  lastEmittedText = fragment.text;
  lastCaptionTime = Date.now();

  if (!receivedFirstCaption) {
    receivedFirstCaption = true;
    console.log('[MeetAI] First caption received — speaker:', fragment.speaker);
  }

  sendToBackground({ type: 'CAPTION_FRAGMENT', payload: fragment });
}

export function startCaptionScraper(): void {
  // Use a long initial window — the URL matches during the lobby before the user
  // has clicked "Join now" and enabled captions. We don't want to cry wolf.
  scheduleNoCapitonsCheck(CAPTIONS_INITIAL_TIMEOUT_MS);

  scraper = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      if (mutation.type === 'characterData') {
        // Text node updated in-place — how Meet updates live captions word by word.
        const el = (mutation.target as Text).parentElement;
        if (!el) continue;
        const fragment = extractFromElement(el);
        if (fragment?.text) handleFragment(fragment);
      } else {
        for (const node of mutation.addedNodes) {
          if (node.nodeType !== Node.ELEMENT_NODE) continue;
          const fragment = extractFromElement(node as Element);
          if (fragment?.text) handleFragment(fragment);
        }
      }
    }
  });

  scraper.observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true,
  });

  startPolling();
}

export function stopCaptionScraper(): void {
  scraper?.disconnect();
  scraper = null;
  if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
  if (noCaptionstimer) { clearTimeout(noCaptionstimer); noCaptionstimer = null; }
  lastEmittedText = '';
  receivedFirstCaption = false;
}

export function getLastCaptionTime(): number {
  return lastCaptionTime;
}
