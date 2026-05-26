// Audio capture fallback via chrome.tabCapture (MV3 offscreen document)
// Only activated when caption scraper fails to detect captions for 60s.

chrome.runtime.onMessage.addListener((message) => {
  if (message.type === 'START_AUDIO_CAPTURE') {
    startCapture(message.payload.tabId);
  }
  if (message.type === 'STOP_AUDIO_CAPTURE') {
    stopCapture();
  }
});

let mediaRecorder: MediaRecorder | null = null;

async function startCapture(tabId: number): Promise<void> {
  try {
    const stream = await (navigator.mediaDevices as unknown as {
      getUserMedia: (constraints: object) => Promise<MediaStream>;
    }).getUserMedia({ audio: { mandatory: { chromeMediaSource: 'tab', chromeMediaSourceId: String(tabId) } } });

    mediaRecorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });
    const chunks: Blob[] = [];

    mediaRecorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };

    // Collect 10-second segments and send to service worker for STT
    mediaRecorder.onstop = async () => {
      const blob = new Blob(chunks, { type: 'audio/webm' });
      const buffer = await blob.arrayBuffer();
      chrome.runtime.sendMessage({ type: 'AUDIO_CHUNK', payload: { buffer } });
      chunks.length = 0;
      if (mediaRecorder?.state !== 'inactive') mediaRecorder?.start(10000);
    };

    mediaRecorder.start(10000);
  } catch (err) {
    console.error('[MeetAI] Audio capture failed', err);
  }
}

function stopCapture(): void {
  mediaRecorder?.stop();
  mediaRecorder = null;
}
