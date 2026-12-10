// Rule-based Korean conjugation for verbs and adjectives (dictionary form ending in 다).
// Covers the forms a beginner meets first, with vowel contraction and the common irregular stems.
// conjugate('가다', 'verb') → [{ key: 'present', label: 'polite present', form: '가요' }, …]

const BASE = 0xac00;
const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
const JUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ';
const JONG = ['', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];

const split = (ch) => {
  const c = ch.charCodeAt(0) - BASE;
  if (c < 0 || c > 11171) return null;
  return { cho: CHO[Math.floor(c / 588)], jung: JUNG[Math.floor((c % 588) / 28)], jong: JONG[c % 28] };
};
const make = (cho, jung, jong = '') => String.fromCharCode(BASE + (CHO.indexOf(cho) * 21 + JUNG.indexOf(jung)) * 28 + JONG.indexOf(jong));
const withFinal = (syl, jong) => { const s = split(syl); return make(s.cho, s.jung, jong); };
const dropFinal = (syl) => { const s = split(syl); return make(s.cho, s.jung); };

// Stems whose irregular behaviour can't be told from the spelling.
const B_REGULAR = new Set(['입', '잡', '좁', '씹', '뽑', '업', '접', '집']);           // 입어요, not 이워요
const B_TO_WA = new Set(['돕', '곱']);                                                // 도와요
const D_IRREGULAR = new Set(['듣', '걷', '묻', '싣', '깨닫', '붇']);                   // 들어요
const S_IRREGULAR = new Set(['낫', '짓', '붓', '잇', '긋', '젓']);                    // 나아요
const H_REGULAR = new Set(['좋', '놓', '넣', '낳', '닿', '쌓', '찧']);                // 좋아요
const REU_EXCEPT = new Set(['따르', '치르', '들르', '다다르']);                       // 따라요 (ㅡ drop)

// Classifies the stem's last syllable.
function analyse(stem) {
  const last = stem.slice(-1);
  const s = split(last);
  const head = stem.slice(0, -1);
  let irr = null;
  if (s.jong === 'ㅂ' && !B_REGULAR.has(stem) && !B_REGULAR.has(last)) irr = 'b';
  else if (s.jong === 'ㄷ' && (D_IRREGULAR.has(stem) || D_IRREGULAR.has(last))) irr = 'd';
  else if (s.jong === 'ㅅ' && (S_IRREGULAR.has(stem) || S_IRREGULAR.has(last))) irr = 's';
  else if (s.jong === 'ㅎ' && !H_REGULAR.has(last) && !H_REGULAR.has(stem)) irr = 'h';
  else if (last === '르' && head && !REU_EXCEPT.has(stem)) irr = 'reu';
  else if (s.jung === 'ㅡ' && !s.jong) irr = 'eu';
  return { last, s, head, irr };
}

// The 아/어 form ("infinitive"): 가, 먹어, 해, 와, 마셔, 도와, 들어, 몰라, 써, 그래.
export function infinitive(stem) {
  if (stem === '이') return '이어';
  if (stem.endsWith('하')) return stem.slice(0, -1) + '해';
  const { last, s, head, irr } = analyse(stem);
  // Bright vowel (ㅏ, ㅗ) in the last syllable takes 아, everything else 어.
  const bright = (jung) => jung === 'ㅏ' || jung === 'ㅗ' || jung === 'ㅑ';

  if (irr === 'b') return head + dropFinal(last) + ((B_TO_WA.has(stem) || B_TO_WA.has(last)) ? '와' : '워');
  if (irr === 'd') return head + withFinal(last, 'ㄹ') + (bright(s.jung) ? '아' : '어');
  if (irr === 's') return head + dropFinal(last) + (bright(s.jung) ? '아' : '어');
  if (irr === 'h') {
    // 그렇 → 그래, 빨갛 → 빨개, 하얗 → 하얘
    const jung = s.jung === 'ㅑ' ? 'ㅒ' : 'ㅐ';
    return head + make(s.cho, jung);
  }
  if (irr === 'reu') {
    const prev = split(head.slice(-1));
    return head.slice(0, -1) + withFinal(head.slice(-1), 'ㄹ') + (bright(prev.jung) ? '라' : '러');
  }
  if (irr === 'eu') {
    // ㅡ drops: 쓰 → 써, 크 → 커, 바쁘 → 바빠, 예쁘 → 예뻐
    const prev = head ? split(head.slice(-1)) : null;
    return head + make(s.cho, prev && bright(prev.jung) ? 'ㅏ' : 'ㅓ');
  }
  if (s.jong) return stem + (bright(s.jung) ? '아' : '어');

  // Open syllable: vowels merge.
  switch (s.jung) {
    case 'ㅏ': case 'ㅓ': case 'ㅐ': case 'ㅔ': case 'ㅕ': return stem;            // 가, 서, 보내, 켜
    case 'ㅗ': return head + make(s.cho, 'ㅘ');                                    // 와, 봐
    case 'ㅜ': return head + make(s.cho, 'ㅝ');                                    // 줘, 배워
    case 'ㅣ': return head + make(s.cho, 'ㅕ');                                    // 마셔, 가르쳐
    case 'ㅚ': return head + make(s.cho, 'ㅙ');                                    // 돼
    default: return stem + '어';                                                   // 쉬어, 띄어
  }
}

// Stem used before 으-endings: (으)세요, (으)ㄹ, (으)면. Returns [stem, needsEu].
function euStem(stem) {
  if (stem.endsWith('하')) return [stem, false];
  const { last, s, head, irr } = analyse(stem);
  if (!s.jong) return [stem, false];
  if (s.jong === 'ㄹ') return [stem, false];                                     // 살 → 사세요 / 살 거예요 / 살면
  if (irr === 'b') return [head + dropFinal(last) + '우', false];                 // 도우세요, 추우면
  if (irr === 'd') return [head + withFinal(last, 'ㄹ'), true];                   // 들으세요
  if (irr === 's') return [head + dropFinal(last), true];                         // 나으세요
  if (irr === 'h') return [head + dropFinal(last), false];                        // 그러세요, 그럴 거예요
  return [stem, true];
}

const addFinal = (text, jong) => text.slice(0, -1) + withFinal(text.slice(-1), jong);
const endsInL = (stem) => split(stem.slice(-1)).jong === 'ㄹ';

const FORMS = [
  { key: 'present', label: 'polite present', both: true },
  { key: 'past', label: 'polite past', both: true },
  { key: 'future', label: 'future (will)', both: true },
  { key: 'formal', label: 'formal present', both: true },
  { key: 'honorific', label: 'honorific present', both: true },
  { key: 'negative', label: 'negative (not)', both: true },
  { key: 'want', label: 'want to', verb: true },
  { key: 'shall', label: 'shall we / I wonder', verb: true },
  { key: 'and', label: 'and (connecting -고)', both: true },
  { key: 'so', label: 'so / and then (-아서/어서)', both: true },
  { key: 'if', label: 'if (-(으)면)', both: true },
  { key: 'but', label: 'but (-지만)', both: true },
];

function form(stem, key, dict) {
  const inf = infinitive(stem);
  const [es, eu] = euStem(stem);
  const lStem = endsInL(stem);
  const noL = lStem ? addFinal(stem, '') : stem; // 살 → 사 (ㄹ drops before ㅂ, ㅅ, ㄴ)
  switch (key) {
    case 'present': return inf + '요';
    case 'past': return addFinal(inf, 'ㅆ') + '어요';
    case 'formal': {
      const s = split(stem.slice(-1));
      if (!s.jong || lStem) return addFinal(noL, 'ㅂ') + '니다';
      return stem + '습니다';
    }
    case 'honorific': return (lStem ? noL : es) + (eu ? '으세요' : '세요');
    case 'future': {
      if (lStem) return stem + ' 거예요';
      return eu ? es + '을 거예요' : addFinal(es, 'ㄹ') + ' 거예요';
    }
    case 'shall': {
      if (lStem) return stem + '까요';
      return eu ? es + '을까요' : addFinal(es, 'ㄹ') + '까요';
    }
    case 'if': return lStem ? stem + '면' : es + (eu ? '으면' : '면');
    case 'want': return stem + '고 싶어요';
    case 'and': return stem + '고';
    case 'but': return stem + '지만';
    case 'so': return inf + '서';
    case 'negative': {
      if (dict === '있다') return '없어요';
      if (dict === '알다') return '몰라요';
      // Noun + 하다 verbs put 안 before 하다: 공부 안 해요.
      if (stem.length > 2 && stem.endsWith('하')) return stem.slice(0, -1) + ' 안 해요';
      return '안 ' + inf + '요';
    }
    default: return '';
  }
}

// All forms for a dictionary word. type: 'verb' | 'adjective'. Returns [] for anything that isn't X다.
export function conjugate(dict, type = 'verb') {
  const word = (dict || '').trim();
  if (!/^[가-힣]+다$/.test(word) || word.length < 2) return [];
  if (word === '이다' || word === '아니다') {
    const base = word === '이다' ? '이에요 / 예요' : '아니에요';
    return [{ key: 'present', label: 'polite present', form: base }];
  }
  const stem = word.slice(0, -1);
  return FORMS.filter(f => f.both || (f.verb && type !== 'adjective'))
    .map(f => ({ key: f.key, label: f.label, form: form(stem, f.key, word) }));
}
