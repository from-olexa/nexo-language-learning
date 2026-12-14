// The AI book test: one test over every unit of an imported textbook, with new exercises written by AI
// in the Library's exercise format (see bookAnswers.js), so Exercise marks them like the book's own.
// It is kept on the book record (local only, like the book) and survives re-importing the book.
import { writeBookTestPart } from './ai';
import { parseItem } from './bookAnswers';

const PARALLEL = 3;

// What the AI gets for a unit: its words and grammar, kept short.
function unitBrief(u) {
  return {
    number: u.number, title: u.title, titleEn: u.titleEn || '',
    words: (u.vocab || []).filter(v => v.ko && v.en).slice(0, 70).map(v => ({ ko: v.ko, en: v.en })),
    grammar: (u.grammar || []).map(g => ({ pattern: g.pattern, meaning: g.short || g.meaningEn || '' })),
  };
}

// Keeps only items the checker can mark: every blank well formed, a pick's answer among its options.
export function validItem(text) {
  if (typeof text !== 'string' || !text.trim() || text.includes('□')) return false;
  if (text.split('[[').length !== text.split(']]').length || text.split('{{').length !== text.split('}}').length) return false;
  const blanks = parseItem(text).filter(p => typeof p !== 'string');
  if (!blanks.length) return false;
  return blanks.every(b => (b.kind === 'pick'
    ? b.options.length > 1 && b.options.includes(b.answer)
    : b.answers.length > 0 && b.answers.every(a => a.trim())));
}

function validChoice(c) {
  const answer = Array.isArray(c?.answer) ? c.answer : [c?.answer];
  return typeof c?.q === 'string' && Array.isArray(c.options) && c.options.length > 1
    && answer.length > 0 && answer.every(a => Number.isInteger(a) && a >= 0 && a < c.options.length);
}

// Turns what the AI wrote for one unit into exercises; anything malformed is dropped, not shown broken.
export function cleanPart(raw, unit, stamp) {
  return raw.map((ex, k) => {
    const items = (ex.items || []).map(it => ({ text: String(it?.text || '').replace(/^\s*\d+\s*[.)]\s+/, '') })).filter(it => validItem(it.text));
    const choices = (ex.choices || []).filter(validChoice).map(c => ({
      q: c.q, options: c.options.map(String), answer: Array.isArray(c.answer) ? c.answer : [c.answer], multi: Array.isArray(c.answer) && c.answer.length > 1,
    }));
    if (!items.length && !choices.length) return null;
    return {
      id: `ai${stamp}-u${unit.number}-${k + 1}`, book: 'AI', unit: unit.number,
      section: ex.section || 'Review', title: ex.title || '', titleEn: ex.titleEn || '',
      ...(items.length ? { items } : {}), ...(choices.length ? { choices } : {}),
    };
  }).filter(Boolean);
}

// Writes the whole test, a few units at a time. onProgress(doneUnits, totalUnits).
// A unit that fails is skipped (listed in `failed`), so one bad reply does not lose the rest.
export async function makeBookTest({ provider, apiKey, language, book, onProgress }) {
  const stamp = Date.now().toString(36);
  const units = book.units.map(unitBrief);
  const parts = new Array(units.length);
  const failed = [];
  let done = 0, next = 0;
  const worker = async () => {
    while (next < units.length) {
      const i = next++;
      const earlier = units.slice(0, i).flatMap(u => u.grammar.map(g => g.pattern));
      try {
        parts[i] = cleanPart(await writeBookTestPart(provider, apiKey, language, book.title, units[i], earlier), units[i], stamp);
      } catch (e) {
        parts[i] = [];
        failed.push(units[i].number);
      }
      onProgress?.(++done, units.length);
    }
  };
  await Promise.all(Array.from({ length: Math.min(PARALLEL, units.length) }, worker));
  const exercises = parts.flat();
  if (!exercises.length) throw new Error('AI did not write any usable exercises. Try again.');
  return { id: `ai${stamp}`, created_at: new Date().toISOString(), exercises, failed: failed.sort((a, b) => a - b) };
}
