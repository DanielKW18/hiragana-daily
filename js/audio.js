// Pronunciation: Tofugu's audio (if imported and online) with the device's Japanese voice as fallback.
import { state, packAudio } from './store.js';

let jaVoice = null;
function pickVoice() {
  if (!('speechSynthesis' in window)) return;
  const voices = speechSynthesis.getVoices().filter((v) => v.lang?.toLowerCase().startsWith('ja'));
  // Prefer natural/online voices when present.
  jaVoice = voices.find((v) => /natural|online|google/i.test(v.name)) || voices[0] || null;
}
if ('speechSynthesis' in window) {
  pickVoice();
  speechSynthesis.addEventListener?.('voiceschanged', pickVoice);
}

export const hasDeviceVoice = () => !!jaVoice;
export const deviceVoiceName = () => jaVoice?.name || null;

let current = null;

function speakDevice(text) {
  return new Promise((resolve) => {
    if (!('speechSynthesis' in window)) return resolve(false);
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'ja-JP';
    if (jaVoice) u.voice = jaVoice;
    u.rate = state.settings.speechRate;
    u.onend = () => resolve(true);
    u.onerror = () => resolve(false);
    speechSynthesis.speak(u);
  });
}

export async function play(text) {
  const src = state.settings.audioSource;
  if (src === 'off') return false;
  const url = packAudio(text);
  if (src === 'auto' && url && navigator.onLine) {
    try {
      current?.pause();
      current = new Audio(url);
      await current.play();
      return true;
    } catch { /* fall through to device voice */ }
  }
  return speakDevice(text);
}

export const canPlay = (text) => state.settings.audioSource !== 'off' && (hasDeviceVoice() || 'speechSynthesis' in window || !!packAudio(text));
