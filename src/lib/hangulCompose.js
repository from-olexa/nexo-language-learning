// Builds Hangul syllables from single letters (jamo), the way a Korean keyboard does:
// ㅎ + ㅏ + ㄴ → 한, then + ㄱ + ㅡ + ㄹ → 한글. A final consonant moves to the next syllable when a
// vowel follows (한 + ㅏ → 하나). Used by the on-screen keyboard.

const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
const JUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ';
const JONG = ['', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
const BASE = 0xac00;

// Vowel pairs that join into one vowel, and consonant pairs that join into one final.
const VOWEL_JOIN = { 'ㅗㅏ': 'ㅘ', 'ㅗㅐ': 'ㅙ', 'ㅗㅣ': 'ㅚ', 'ㅜㅓ': 'ㅝ', 'ㅜㅔ': 'ㅞ', 'ㅜㅣ': 'ㅟ', 'ㅡㅣ': 'ㅢ' };
const FINAL_JOIN = { 'ㄱㅅ': 'ㄳ', 'ㄴㅈ': 'ㄵ', 'ㄴㅎ': 'ㄶ', 'ㄹㄱ': 'ㄺ', 'ㄹㅁ': 'ㄻ', 'ㄹㅂ': 'ㄼ', 'ㄹㅅ': 'ㄽ', 'ㄹㅌ': 'ㄾ', 'ㄹㅍ': 'ㄿ', 'ㄹㅎ': 'ㅀ', 'ㅂㅅ': 'ㅄ' };
const FINAL_SPLIT = Object.fromEntries(Object.entries(FINAL_JOIN).map(([pair, joined]) => [joined, [...pair]]));
const VOWEL_SPLIT = Object.fromEntries(Object.entries(VOWEL_JOIN).map(([pair, joined]) => [joined, [...pair]]));

export const isVowel = (j) => JUNG.includes(j);
export const isConsonant = (j) => CHO.includes(j) || JONG.includes(j);

const make = (cho, jung, jong = '') => String.fromCharCode(BASE + (CHO.indexOf(cho) * 21 + JUNG.indexOf(jung)) * 28 + JONG.indexOf(jong));
const split = (ch) => {
  const code = ch.charCodeAt(0) - BASE;
  if (code < 0 || code > 11171) return null;
  return { cho: CHO[Math.floor(code / 588)], jung: JUNG[Math.floor((code % 588) / 28)], jong: JONG[code % 28] };
};

// Adds one jamo to the end of the text and returns the new text.
export function addJamo(text, jamo) {
  const last = text.slice(-1), head = text.slice(0, -1);
  const s = last ? split(last) : null;

  if (isVowel(jamo)) {
    if (s) {
      // 하 + ㅏ? only a vowel that joins (오 + ㅏ → 와) changes the syllable
      if (!s.jong) { const joined = VOWEL_JOIN[s.jung + jamo]; return joined ? head + make(s.cho, joined) : text + jamo; }
      // 한 + ㅏ → 하나: the final moves to the new syllable (닭 + ㅏ → 달가)
      const parts = FINAL_SPLIT[s.jong];
      if (parts) return head + make(s.cho, s.jung, parts[0]) + make(parts[1], jamo);
      if (CHO.includes(s.jong)) return head + make(s.cho, s.jung) + make(s.jong, jamo);
      return text + jamo;
    }
    if (CHO.includes(last)) return head + make(last, jamo); // ㅎ + ㅏ → 하
    if (isVowel(last)) { const joined = VOWEL_JOIN[last + jamo]; return joined ? head + joined : text + jamo; }
    return text + jamo;
  }

  // consonant
  if (s) {
    if (!s.jong) return JONG.includes(jamo) ? head + make(s.cho, s.jung, jamo) : text + jamo; // 하 + ㄴ → 한
    const joined = FINAL_JOIN[s.jong + jamo];
    if (joined) return head + make(s.cho, s.jung, joined);                                  // 달 + ㄱ → 닭
  }
  return text + jamo;
}

// Backspace removes the last letter, not the whole syllable: 한 → 하 → ㅎ.
export function removeJamo(text) {
  const last = text.slice(-1), head = text.slice(0, -1);
  const s = last ? split(last) : null;
  if (!s) {
    if (VOWEL_SPLIT[last]) return head + VOWEL_SPLIT[last][0];
    return head;
  }
  if (s.jong) return head + (FINAL_SPLIT[s.jong] ? make(s.cho, s.jung, FINAL_SPLIT[s.jong][0]) : make(s.cho, s.jung));
  if (VOWEL_SPLIT[s.jung]) return head + make(s.cho, VOWEL_SPLIT[s.jung][0]);
  return head + s.cho;
}
