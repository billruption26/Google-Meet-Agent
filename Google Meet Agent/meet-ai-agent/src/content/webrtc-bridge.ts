import { sendToBackground } from '@/shared/message-bus';
import type { CaptionFragment } from '@/shared/types';

const deviceNames = new Map<string, string>();
// key = `${deviceId}/${messageId}` → last messageVersion seen
const lastVersion = new Map<string, number>();

export function startWebRTCBridge(): void {
  document.documentElement.addEventListener('MeetAI-device', (e: Event) => {
    const { deviceId, deviceName } = (e as CustomEvent<{ deviceId: string; deviceName: string }>).detail;
    if (deviceId && deviceName) deviceNames.set(deviceId, deviceName);
  });

  document.documentElement.addEventListener('MeetAI-caption', (e: Event) => {
    const { deviceId, text, messageId, messageVersion, timestamp } = (
      e as CustomEvent<{
        deviceId: string;
        text: string;
        messageId: number;
        messageVersion: number;
        timestamp: number;
      }>
    ).detail;

    // Deduplicate: same sentence is sent with increasing messageVersions as words are typed.
    // Only forward when we see a new/higher version (or a brand-new messageId).
    const key = `${deviceId}/${messageId}`;
    if (messageVersion <= (lastVersion.get(key) ?? -1)) return;
    lastVersion.set(key, messageVersion);

    const speaker = deviceNames.get(deviceId) ?? 'Unknown';
    const fragment: CaptionFragment = { speaker, text, timestamp };
    sendToBackground({ type: 'CAPTION_FRAGMENT', payload: fragment });
  });
}
