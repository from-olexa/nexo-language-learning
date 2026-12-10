import { createEntry } from '../../lib/srs';

// Turning book words and sentences into flashcards: a guessed part of speech, tags and notes that say
// where the card came from, and the unit's sentences that use a word as that word's child cards.

// A word ending in 다 is a verb, or an adjective when the book translates it "to be …" (크다 "to be big").
export function guessPos(w) {
  if (w.kind === 'sentence' || w.kind === 'phrase') return 'expression';
  const ko = w.ko.trim();
  // 밥을 먹다 is still a verb; 반갑습니다 (a set phrase in the polite form) is not.
  if (ko.endsWith('다') && !ko.endsWith('니다')) return /^to be\b/i.test(w.en || '') ? 'adjective' : 'verb';
  if (/\s/.test(ko) || /[?.!]$/.test(ko) || /요$/.test(ko) || ko.endsWith('니다')) return 'expression';
  return 'noun';
}

// Particles and copula endings that may follow a noun inside a sentence (책 in 책이에요, 책상 is not 책).
const AFTER_NOUN = /^(이|가|은|는|을|를|도|에|에서|에게|한테|의|와|과|하고|랑|이랑|만|부터|까지|로|으로|요|이에요|예요|이에요\?|예요\?|입니다|입니까|이고|고|이세요|세요|이야|야|씨|님|들|이랑)*$/;
const strip = (s) => s.replace(/[.,!?…~"“”'()]/g, ' ');

// Does the sentence use this word? Verbs and adjectives are matched by their stem (가르치다 → 가르쳐요 is
// missed, 공부하다 → 공부해요 is found); a one-syllable stem only in its plain polite forms, to avoid noise.
export function usesWord(sentence, word) {
  const ko = word.trim();
  if (!ko) return false;
  if (/\s/.test(ko)) return sentence.includes(ko.replace(/다$/, ''));
  const tokens = strip(sentence).split(/\s+/).filter(Boolean);
  if (ko.endsWith('다') && ko.length > 1) {
    const stem = ko.endsWith('하다') && ko.length > 2 ? ko.slice(0, -2) : ko.slice(0, -1);
    if (stem.length >= 2) return tokens.some(t => t.startsWith(stem));
    return tokens.some(t => [`${stem}요`, `${stem}세요`, `${stem}고`, `${stem}지만`].includes(t));
  }
  return tokens.some(t => t === ko || (t.startsWith(ko) && AFTER_NOUN.test(t.slice(ko.length))));
}

// The vocabulary group becomes a tag ("countries", "numbers-2"); catch-all groups are left out.
const NO_TAG = /^(more words|from the workbook)/i;
const slug = (s) => (s && !NO_TAG.test(s) ? s.toLowerCase().replace(/[^a-z0-9가-힣]+/g, '-').replace(/^-|-$/g, '') : '');

export function sourceInfo(book, unit, w) {
  const unitTag = `${book.id}-u${String(unit.number).padStart(2, '0')}`;
  return {
    notes: [book.title, `Unit ${unit.number}`, w.page && `${w.source || ''} p.${w.page}`.trim()].filter(Boolean).join(' · '),
    tags: [...new Set([book.id, unitTag, slug(w.group), w.kind === 'sentence' || w.kind === 'phrase' ? w.kind : null].filter(Boolean))],
  };
}

// New entries for the given words: each word card, and as its children the unit sentences that use it
// (each sentence once, under the longest matching word; sentences already in the flashcards are skipped).
export function buildWordCards(words, sentences, known, book, unit) {
  const out = [];
  const cards = words.map(w => {
    const e = createEntry({ hangul: w.ko, meaning: w.en || '', part_of_speech: guessPos(w), ...sourceInfo(book, unit, w) });
    out.push(e);
    return { w, e };
  });
  const taken = new Set();
  sentences
    .filter(s => !known.has(s.ko.trim()))
    .forEach(s => {
      if (taken.has(s.ko)) return;
      const owner = cards.filter(c => c.w.ko !== s.ko && usesWord(s.ko, c.w.ko)).sort((a, b) => b.w.ko.length - a.w.ko.length)[0];
      if (!owner) return;
      taken.add(s.ko);
      out.push(createEntry({
        type: 'child', subtype: 'sentence', parent_id: owner.e.id,
        hangul: s.ko, meaning: s.en || '', part_of_speech: 'expression', ...sourceInfo(book, unit, { ...s, kind: 'sentence' }),
      }));
    });
  return out;
}

// The existing word a sentence or phrase belongs under (the longest word of the flashcards it uses), or null.
export function findParentWord(ko, entries) {
  return (entries || [])
    .filter(e => e.type === 'word' && e.hangul?.trim() && e.hangul.trim() !== ko.trim() && usesWord(ko, e.hangul))
    .sort((a, b) => b.hangul.trim().length - a.hangul.trim().length)[0] || null;
}
