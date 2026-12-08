let voiceCache = null;
let voicesLoaded = false;
let configuredVoiceName = '';

export function configureAudio(voiceName) {
  configuredVoiceName = voiceName || '';
  voiceCache = null; // reset so next speak() re-evaluates
}

function getVoice() {
  if (voiceCache !== null) return voiceCache;
  const voices = speechSynthesis.getVoices();
  voiceCache = configuredVoiceName
    ? (voices.find(v => v.name === configuredVoiceName) ?? null)
    : null;
  return voiceCache;
}

export function speak(text, rate = 0.9) {
  if (!window.speechSynthesis) return;
  speechSynthesis.cancel();
  const voice = getVoice();
  if (!voice) return; // no voice configured — stay silent
  const utt = new SpeechSynthesisUtterance(text);
  utt.voice = voice;
  utt.lang = voice.lang;
  utt.rate = rate;
  speechSynthesis.speak(utt);
}

export function stopSpeech() {
  if (window.speechSynthesis) speechSynthesis.cancel();
}

export function isSpeechAvailable() {
  return 'speechSynthesis' in window && !!configuredVoiceName && getVoice() !== null;
}

// Call once on app init to pre-load voices (Chrome async quirk)
export function initSpeech() {
  if (!('speechSynthesis' in window) || voicesLoaded) return;
  voicesLoaded = true;
  speechSynthesis.getVoices();
  speechSynthesis.addEventListener('voiceschanged', () => {
    voiceCache = null; // clear so next call re-evaluates with fresh voice list
  });
}
