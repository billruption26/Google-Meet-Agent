import { startMeetingDetector } from './meeting-detector';
import { startWebRTCBridge } from './webrtc-bridge';

startWebRTCBridge();   // Register listeners before any captions arrive
// Caption scraper lifecycle is managed inside meeting-detector:
// started after onMeetingJoined, stopped after onMeetingLeft.
startMeetingDetector();
