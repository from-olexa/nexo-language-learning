// Hints for textbook exercises: which of the book's words a sentence uses, with their English, and the
// grammar point the exercise practises. Built from the book itself (vocab lists, grammar), no AI needed.
import { conjugate } from './conjugate.js';
import { exerciseItems } from './bookAnswers.js';

const PARTICLES = /^(?:은|는|이|가|을|를|에|에서|에게|한테|도|의|와|과|랑|이랑|하고|로|으로|만|부터|까지|께서|보다|처럼|요|이에요|예요|입니다|이세요|세요)?$/;
const ENDINGS = /^(?:요|네요|고|지만|세요|셨어요|셔요|서|면|니까|러|려고|고요|죠|지요|ㅂ니다|습니다|니다|ㄹ까요|ㄹ게요|겠어요|자|기|는|던|도|야|어요|아요|었어요|았어요|였어요)$/;
const tokens = (s) => s.replace(/[.,!?…~"“”'‘’()[\]]/g, ' ').split(/\s+/).filter(Boolean);

// The beginnings a conjugated verb or adjective can take: 춥다 → 춥 (춥네요, 춥고), 추워 (추워요), 추웠 (추웠어요), 추우 (추우면).
function verbStarts(dict) {
  const stem = dict.slice(0, -1);
  const forms = Object.fromEntries([...conjugate(dict, 'verb'), ...conjugate(dict, 'adjective')].map(f => [f.key, f.form.split(' / ')[0]]));
  const cut = (f, end) => (f && f.endsWith(end) ? f.slice(0, -end.length) : '');
  const out = new Set([stem, cut(forms.present, '요'), cut(forms.past, '어요') || cut(forms.past, '아요'), cut(forms.honorific, '세요')]);
  out.delete('');
  return [...out];
}

// One dictionary entry → a test for a token: does this token use the word?
function matcherFor(ko) {
  const words = ko.trim().split(/\s+/);
  const last = words[words.length - 1];
  const fixed = words.slice(0, -1); // "게임을 하다": 게임을 must be there too
  if (/다$/.test(last) && last.length >= 2) {
    const starts = verbStarts(last).filter(Boolean);
    // One-syllable beginnings (사, 가, 와) also start many unrelated words (사람, 가방): a verb ending must follow.
    const verb = (t) => starts.some(s => t.startsWith(s) && (s.length >= 2 ? t.length <= s.length + 4 : ENDINGS.test(t.slice(s.length))));
    return (toks, text) => fixed.every(f => text.includes(f)) && toks.some(verb);
  }
  if (words.length > 1) return (toks, text) => text.includes(ko.trim());
  // Nouns: the word itself, or with a particle after it. A one-syllable noun needs exactly that.
  return (toks) => toks.some(t => t.startsWith(ko) && (ko.length >= 2 ? t.length <= ko.length + 4 : PARTICLES.test(t.slice(ko.length))));
}

// Every word of the book, once (the first unit that lists it wins). lexiconFor keeps one per book.
const cache = new WeakMap();
export function lexiconFor(book) {
  if (!cache.has(book)) cache.set(book, buildLexicon(book));
  return cache.get(book);
}
export function buildLexicon(book) {
  const seen = new Set(), out = [];
  for (const u of book?.units || []) {
    for (const v of u.vocab || []) {
      const ko = v.ko?.trim();
      if (!ko || !v.en || seen.has(ko)) continue;
      seen.add(ko);
      out.push({ ko, en: v.en, unit: u.number, test: matcherFor(ko) });
    }
  }
  return out;
}

// The book's words used in a sentence, in the order they appear; a word inside a longer match
// ("사람" in "한국 사람") is left out.
export function wordsIn(sentence, lexicon) {
  const text = sentence || '', toks = tokens(text);
  const hits = lexicon.filter(w => w.test(toks, text)).sort((a, b) => b.ko.length - a.ko.length);
  const at = (ko) => { const i = text.indexOf(ko.replace(/다$/, '').slice(0, 2)); return i < 0 ? text.length : i; };
  return hits.filter((w, i) => !hits.slice(0, i).some(h => h.ko.includes(w.ko)))
    .sort((a, b) => at(a.ko) - at(b.ko))
    .map(({ ko, en }) => ({ ko, en }));
}

// The grammar point an exercise practises: its section names one of the book's patterns ("A/V-네요").
export function grammarFor(ex, book) {
  const norm = (s) => (s || '').replace(/\s+/g, '');
  for (const u of book?.units || []) {
    const g = (u.grammar || []).find(x => norm(x.pattern) === norm(ex.section));
    if (g) return { pattern: g.pattern, meaning: g.short || g.meaningEn || '' };
  }
  return null;
}

// Each item as a full sentence with the right answers filled in (for hints and translations).
export function filledItems(ex) {
  return exerciseItems(ex).map(it => it.cells
    .map(cell => cell.map(p => (typeof p === 'string' ? p : p.kind === 'pick' ? p.answer : p.answers[0])).join('').trim())
    .filter(Boolean).join(' · '));
}
