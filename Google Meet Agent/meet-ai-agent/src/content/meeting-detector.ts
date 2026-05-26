import { sendToBackground } from '@/shared/message-bus';
import { MEETING_URL_PATTERN, STORAGE_KEYS } from '@/shared/constants';
import { generateId } from '@/shared/utils';
import { startCaptionScraper, stopCaptionScraper } from './caption-scraper';
import type { MeetingContext, Attendee } from '@/shared/types';

let currentMeetingId: string | null = null;

function isInMeeting(): boolean {
  return MEETING_URL_PATTERN.test(window.location.href);
}

function extractMeetingTitle(): string {
  // Try document title first (usually set to meeting title in Meet)
  const title = document.title.replace(' - Google Meet', '').trim();
  if (title && title !== 'Google Meet') return title;

  // Try calendar event overlay
  const titleEl = document.querySelector('[data-meeting-title], [jsname="r4nke"]');
  if (titleEl?.textContent) return titleEl.textContent.trim();

  return 'Untitled Meeting';
}

function extractAttendees(): Attendee[] {
  const attendees: Attendee[] = [];
  // Participant list items in Meet's people panel
  const items = document.querySelectorAll('[data-participant-id], [jsname="EydYod"] [data-self-name]');
  items.forEach((el) => {
    const name = el.getAttribute('data-participant-id') || el.textContent?.trim() || '';
    if (name) attendees.push({ name, email: '' });
  });
  return attendees;
}

async function getUserInfo(): Promise<{ email: string; name: string }> {
  // chrome.identity is only available in service workers, not content scripts.
  // Read account info from the Meet page DOM instead.
  const metaEmail = document.querySelector<HTMLMetaElement>('meta[name="user-email"]')?.content
    || document.querySelector<HTMLMetaElement>('meta[itemprop="email"]')?.content
    || '';
  const metaName = document.querySelector<HTMLMetaElement>('meta[name="user-name"]')?.content
    || document.querySelector<HTMLMetaElement>('meta[itemprop="name"]')?.content
    || '';

  // Fallback: ask the service worker, which does have chrome.identity
  if (!metaEmail) {
    return new Promise((resolve) => {
      chrome.runtime.sendMessage({ type: 'GET_USER_INFO' }, (response) => {
        if (chrome.runtime.lastError || !response) {
          resolve({ email: '', name: '' });
        } else {
          resolve({ email: response.email || '', name: response.name || '' });
        }
      });
    });
  }

  return { email: metaEmail, name: metaName };
}

function areCaptionsActive(): boolean {
  return ['[aria-live="polite"]', '[aria-live="assertive"]', '[jsname="tgaKEf"]'].some(
    (sel) => !!document.querySelector(sel)?.textContent?.trim()
  );
}

function tryEnableCaptions(): void {
  if (areCaptionsActive()) return; // already on — don't toggle them off
  // Meet listens for keyboard shortcuts on both document and window
  const event = new KeyboardEvent('keydown', { key: 'c', code: 'KeyC', bubbles: true, cancelable: true });
  document.dispatchEvent(event);
}

function autoEnableCaptions(): void {
  // The URL matches in the pre-join lobby where Meet's CC button doesn't exist yet.
  // Retry at increasing intervals so at least one attempt fires after the meeting UI loads.
  [2_000, 6_000, 15_000].forEach((delay) => setTimeout(tryEnableCaptions, delay));
  chrome.storage.session.set({ captionsAutoEnabled: true }).catch(() => {});
}

async function onMeetingJoined(): Promise<void> {
  if (currentMeetingId) return;
  currentMeetingId = generateId();

  autoEnableCaptions();

  const { email, name } = await getUserInfo();
  const context: MeetingContext = {
    meetingId: currentMeetingId,
    title: extractMeetingTitle(),
    organizer: name,
    attendees: extractAttendees(),
    agenda: '',
    userEmail: email,
    userName: name,
    startTime: new Date().toISOString(),
  };

  // Best-effort: write context for SW self-bootstrap fallback. Don't let failure block critical path.
  chrome.storage.session.set({ [STORAGE_KEYS.MEETING_CONTEXT]: context }).catch(() => {});

  await sendToBackground({ type: 'MEETING_STARTED', payload: context });
  // Start scraper only now — avoids the 60s no-caption timer firing during the lobby.
  startCaptionScraper();
}

async function onMeetingLeft(): Promise<void> {
  if (!currentMeetingId) return;
  stopCaptionScraper();
  await sendToBackground({ type: 'MEETING_ENDED', payload: { meetingId: currentMeetingId } });
  currentMeetingId = null;
}

export function startMeetingDetector(): void {
  // Check on initial load
  if (isInMeeting()) onMeetingJoined();

  // Watch for URL changes (Meet uses pushState navigation)
  let lastUrl = window.location.href;
  const observer = new MutationObserver(() => {
    if (window.location.href !== lastUrl) {
      lastUrl = window.location.href;
      if (isInMeeting()) {
        onMeetingJoined();
      } else {
        onMeetingLeft();
      }
    }
  });
  observer.observe(document, { subtree: true, childList: true });
}
