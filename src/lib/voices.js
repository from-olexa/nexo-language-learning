// Helpers for choosing a text-to-speech voice for the learner's target language.

// One short, natural sentence per language, keyed by the primary language subtag.
const SAMPLE_PHRASES = {
  ko: '안녕하세요, 만나서 반가워요.',
  ja: 'こんにちは、はじめまして。',
  zh: '你好，很高兴认识你。',
  es: 'Hola, ¿cómo estás?',
  fr: 'Bonjour, comment ça va ?',
  de: 'Hallo, wie geht es dir?',
  it: 'Ciao, come stai?',
  pt: 'Olá, tudo bem?',
  he: 'שלום, מה שלומך?',
  ar: 'مرحبا، كيف حالك؟',
  ru: 'Привет, как дела?',
  tr: 'Merhaba, nasılsın?',
  hi: 'नमस्ते, आप कैसे हैं?',
  nl: 'Hallo, hoe gaat het?',
  en: 'Hello, nice to meet you.',
};

export const primaryLang = (tag) => (tag || '').slice(0, 2).toLowerCase();

// Voices that sound like machines or toys. Hidden everywhere, even in "show all".
// The first group is macOS novelty voices; the second is the old Eloquence synthesizer
// (Eddy, Flo, Grandma, ...) that ships in every language.
const NOVELTY = new Set([
  'albert', 'bad news', 'bahh', 'bells', 'boing', 'bubbles', 'cellos', 'deranged', 'fred',
  'good news', 'hysterical', 'jester', 'junior', 'kathy', 'organ', 'pipe organ', 'ralph',
  'superstar', 'trinoids', 'whisper', 'wobble', 'zarvox',
]);
const ELOQUENCE = new Set(['eddy', 'flo', 'grandma', 'grandpa', 'reed', 'rocko', 'sandy', 'shelley']);

// macOS lists a per-language variant as "Eddy (Korean (South Korea))"; compare the base name only.
const baseName = (name) => name.split(' (')[0].trim().toLowerCase();

export const isRobotic = (voice) => {
  const base = baseName(voice.name);
  return NOVELTY.has(base) || ELOQUENCE.has(base);
};

// Higher is better: "Enhanced", "Premium", "Natural" and "Neural" voices are the most human;
// Google's online voices in Chrome are next; everything else comes last.
export function qualityRank(voice) {
  if (/enhanced|premium|natural|neural/i.test(voice.name)) return 0;
  if (/google/i.test(voice.name)) return 1;
  return 2;
}

// Voices for one language. Exact region matches (ko-KR for ko-KR) come first, then other
// regions of the same language. Within each group, more natural voices come first, then
// voices stored on this device (they work offline). Robotic voices are never returned.
// With no langCode, all non-robotic voices are returned.
export function voicesForLanguage(voices, langCode) {
  const usable = voices.filter(v => !isRobotic(v));
  if (!langCode) return sortVoices(usable);
  const primary = primaryLang(langCode);
  const exact = usable.filter(v => v.lang.toLowerCase() === langCode.toLowerCase());
  const sameLanguage = usable.filter(v => primaryLang(v.lang) === primary && !exact.includes(v));
  return [...sortVoices(exact), ...sortVoices(sameLanguage)];
}

function sortVoices(list) {
  return [...list].sort((a, b) =>
    qualityRank(a) - qualityRank(b)
    || Number(b.localService) - Number(a.localService)
    || a.name.localeCompare(b.name));
}

export function pickDefaultVoice(voices, langCode) {
  return voicesForLanguage(voices, langCode)[0]?.name ?? '';
}

// Speaks the sample with the given voice. Does not depend on the saved voice setting,
// so the learner can audition voices before choosing one.
export function speakSample(voice) {
  if (!('speechSynthesis' in window) || !voice) return;
  speechSynthesis.cancel();
  const text = SAMPLE_PHRASES[primaryLang(voice.lang)] ?? SAMPLE_PHRASES.en;
  const utt = new SpeechSynthesisUtterance(text);
  utt.voice = voice;
  utt.lang = voice.lang;
  utt.rate = 0.9;
  speechSynthesis.speak(utt);
}
