export function isMicAvailable() {
  return !!(window.SpeechRecognition || window.webkitSpeechRecognition);
}

export function createRecognition(lang = 'ko-KR') {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return null;
  const r = new SR();
  r.lang = lang;
  r.interimResults = true; // live text while speaking; also a fallback when Stop comes before a final result
  r.maxAlternatives = 3;
  return r;
}

// Remove spaces + punctuation for loose Korean string comparison
export function normalizeKorean(s) {
  return (s || '').replace(/[\s​.,!?~…]/g, '').toLowerCase();
}

// Vowels Korean speakers no longer tell apart: ㅐ/ㅔ, ㅒ/ㅖ, ㅙ/ㅞ/ㅚ. Speech recognition picks either
// spelling (에 often comes back as 애 or 예), so the check treats each group as one sound.
const SAME_VOWEL = { 1: 5, 3: 7, 10: 11, 15: 11 }; // jungseong index → the index it sounds like
function soundKey(s) {
  return [...normalizeKorean(s)].map(ch => {
    const c = ch.charCodeAt(0) - 0xAC00;
    if (c < 0 || c > 11171) return ch;
    const cho = Math.floor(c / 588), jung = Math.floor((c % 588) / 28), jong = c % 28;
    return String.fromCharCode(0xAC00 + cho * 588 + (SAME_VOWEL[jung] ?? jung) * 28 + jong);
  }).join('');
}
export const soundsSame = (heard, target) => soundKey(heard) === soundKey(target);

// Why recognition stopped without words, in plain language. Chrome sends speech to Google's servers,
// so 'network' means that service could not be reached (offline, VPN, or a blocked Google domain).
export const RECOGNITION_ERRORS = {
  'no-speech': 'No speech came through. Check that the right microphone is picked in your browser and system settings.',
  'audio-capture': 'No microphone was found, or another app is using it.',
  'network': 'The speech service could not be reached. Check your connection or VPN.',
  'service-not-allowed': 'The browser blocked speech recognition here. Chrome or Edge on a computer works best.',
  'language-not-supported': 'This browser cannot recognise Korean.',
};

// Returns 'granted' | 'denied' | 'prompt' | 'unknown'
export async function checkMicPermission() {
  if (!navigator.permissions) return 'unknown';
  try {
    const result = await navigator.permissions.query({ name: 'microphone' });
    return result.state;
  } catch {
    return 'unknown';
  }
}

// Triggers the browser permission prompt. Returns 'granted' or 'denied'.
export async function requestMicPermission() {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    stream.getTracks().forEach(t => t.stop());
    return 'granted';
  } catch {
    return 'denied';
  }
}
