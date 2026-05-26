// Runs in MAIN world (page context) — no chrome APIs available.
// Patches RTCPeerConnection to intercept Google Meet's "captions" data channel
// and window.fetch to capture pre-meeting device names.
// Communicates back to the isolated content script via CustomEvents.

// ─── Protobuf helpers ────────────────────────────────────────────────────────

function readVarint(bytes: Uint8Array, pos: number): [bigint, number] {
  let result = 0n, shift = 0n;
  while (pos < bytes.length) {
    const b = bytes[pos++];
    result |= BigInt(b & 0x7F) << shift;
    shift += 7n;
    if (!(b & 0x80)) break;
  }
  return [result, pos];
}

interface RawField {
  fieldNum: number;
  wireType: number;
  /** string if wire type 2, bigint if wire type 0, undefined otherwise */
  value: string | bigint | undefined;
  /** raw bytes if wire type 2 */
  raw?: Uint8Array;
}

// Walk a protobuf message, yielding each field.
function* iterFields(bytes: Uint8Array, start = 0, end = bytes.length): Generator<RawField> {
  let pos = start;
  while (pos < end) {
    const [tag, next] = readVarint(bytes, pos);
    pos = next;
    const fieldNum = Number(tag >> 3n);
    const wireType = Number(tag & 7n);
    if (wireType === 0) {
      const [val, n] = readVarint(bytes, pos);
      pos = n;
      yield { fieldNum, wireType, value: val };
    } else if (wireType === 2) {
      const [len, contentStart] = readVarint(bytes, pos);
      const contentEnd = contentStart + Number(len);
      if (contentEnd > bytes.length) return;
      const raw = bytes.slice(contentStart, contentEnd);
      let value: string | undefined;
      try { value = new TextDecoder().decode(raw); } catch { value = undefined; }
      yield { fieldNum, wireType, value, raw };
      pos = contentEnd;
    } else if (wireType === 5) {
      pos += 4;
      yield { fieldNum, wireType, value: undefined };
    } else if (wireType === 1) {
      pos += 8;
      yield { fieldNum, wireType, value: undefined };
    } else {
      return; // unknown wire type — stop
    }
  }
}

// ─── Caption message parser ───────────────────────────────────────────────────

interface CaptionData {
  deviceId: string;
  text: string;
  messageId: number;
  messageVersion: number;
}

// Parse a BTranscriptMessageWrapper from the "captions" data channel.
// Outer message: field 1 (wire 2) → BTranscriptMessage
// BTranscriptMessage: field1=deviceId(str), field2=messageId(varint),
//                     field3=messageVersion(varint), field6=text(str)
function parseCaptionMessage(bytes: Uint8Array): CaptionData | null {
  try {
    // Outer wrapper must start with field 1, wire type 2
    if (bytes[0] !== 0x0A) return null;

    let innerBytes: Uint8Array | null = null;
    for (const f of iterFields(bytes)) {
      if (f.fieldNum === 1 && f.wireType === 2 && f.raw) { innerBytes = f.raw; break; }
    }
    if (!innerBytes) return null;

    let deviceId = '', text = '', messageId = 0, messageVersion = 0;
    for (const f of iterFields(innerBytes)) {
      if (f.fieldNum === 1 && f.wireType === 2 && typeof f.value === 'string') deviceId = f.value;
      else if (f.fieldNum === 2 && f.wireType === 0 && typeof f.value === 'bigint') messageId = Number(f.value);
      else if (f.fieldNum === 3 && f.wireType === 0 && typeof f.value === 'bigint') messageVersion = Number(f.value);
      else if (f.fieldNum === 6 && f.wireType === 2 && typeof f.value === 'string') text = f.value;
    }

    if (!deviceId || !text) return null;
    return { deviceId, text, messageId, messageVersion };
  } catch {
    return null;
  }
}

// ─── Device list parser ───────────────────────────────────────────────────────

interface DeviceInfo {
  deviceId: string;
  deviceName: string;
}

// Scan the entire protobuf blob recursively, collecting any nested message that
// looks like a device record: field 1 = numeric-ish deviceId, field 2 = display name.
function parseDeviceList(bytes: Uint8Array): DeviceInfo[] {
  const results: DeviceInfo[] = [];
  const seen = new Set<string>();

  function scan(data: Uint8Array): void {
    if (data.length < 2) return;
    // Try to interpret this chunk as a device record
    let id = '', name = '';
    for (const f of iterFields(data)) {
      if (f.fieldNum === 1 && f.wireType === 2 && typeof f.value === 'string') id = f.value;
      if (f.fieldNum === 2 && f.wireType === 2 && typeof f.value === 'string') name = f.value;
    }
    // Heuristic: a valid device entry has a non-empty numeric-ish id and a name
    if (id && name && /^\d+$/.test(id) && !seen.has(id)) {
      seen.add(id);
      results.push({ deviceId: id, deviceName: name });
    }
    // Recurse into nested length-delimited fields
    for (const f of iterFields(data)) {
      if (f.wireType === 2 && f.raw && f.raw.length > 4) scan(f.raw);
    }
  }

  scan(bytes);
  return results;
}

// ─── gzip helper ─────────────────────────────────────────────────────────────

async function maybeInflate(bytes: Uint8Array): Promise<Uint8Array> {
  if (bytes.length > 3 && bytes[0] === 0x1F && bytes[1] === 0x8B && bytes[2] === 0x08) {
    try {
      const ds = new DecompressionStream('gzip');
      const writer = ds.writable.getWriter();
      const reader = ds.readable.getReader();
      writer.write(bytes);
      writer.close();
      const chunks: Uint8Array[] = [];
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
      }
      const total = chunks.reduce((n, c) => n + c.length, 0);
      const out = new Uint8Array(total);
      let off = 0;
      for (const c of chunks) { out.set(c, off); off += c.length; }
      return out;
    } catch {
      return bytes;
    }
  }
  return bytes;
}

// ─── RTCPeerConnection patch ──────────────────────────────────────────────────

const _createDataChannel = RTCPeerConnection.prototype.createDataChannel;
RTCPeerConnection.prototype.createDataChannel = function (
  label: string,
  options?: RTCDataChannelInit
): RTCDataChannel {
  const channel: RTCDataChannel = _createDataChannel.apply(this, [label, options]);
  if (label === 'captions') {
    channel.addEventListener('message', async (event: MessageEvent) => {
      const bytes = await maybeInflate(new Uint8Array(event.data as ArrayBuffer));
      const caption = parseCaptionMessage(bytes);
      if (caption) {
        document.documentElement.dispatchEvent(
          new CustomEvent('MeetAI-caption', {
            detail: { ...caption, timestamp: Date.now() },
          })
        );
      }
    });
  }
  return channel;
};

// ─── fetch intercept for device names ────────────────────────────────────────

const _fetch = window.fetch.bind(window);
window.fetch = function (...args: Parameters<typeof fetch>): Promise<Response> {
  return _fetch(...args).then((response) => {
    const url =
      typeof args[0] === 'string' ? args[0] : (args[0] as Request).url;
    if (url.includes('SyncMeetingSpaceCollections')) {
      response
        .clone()
        .arrayBuffer()
        .then((buf) => {
          // Response body is base64-encoded protobuf
          let decoded: Uint8Array;
          try {
            const text = new TextDecoder().decode(new Uint8Array(buf));
            decoded = Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
          } catch {
            decoded = new Uint8Array(buf);
          }
          const devices = parseDeviceList(decoded);
          for (const d of devices) {
            document.documentElement.dispatchEvent(
              new CustomEvent('MeetAI-device', { detail: d })
            );
          }
        })
        .catch(() => null);
    }
    return response;
  });
} as typeof fetch;
