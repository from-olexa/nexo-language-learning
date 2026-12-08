export function isMicAvailable() {
  return !!(window.SpeechRecognition || window.webkitSpeechRecognition);
}

export function createRecognition(lang = 'ko-KR') {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return null;
  const r = new SR();
  r.lang = lang;
  r.interimResults = false;
  r.maxAlternatives = 3;
  return r;
}

// Remove spaces + punctuation for loose Korean string comparison
export function normalizeKorean(s) {
  return (s || '').replace(/[\s​.,!?~…]/g, '').toLowerCase();
}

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
