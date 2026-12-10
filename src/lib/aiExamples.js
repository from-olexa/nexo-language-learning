import { createEntry } from './srs';
import { generateExamplesBatch } from './ai';

// AI-written example cards for words that have too few: one phrase and two sentences each, as child cards.
// A word "needs" examples when it has fewer than two phrases/sentences (conjugation cards don't count).
export const EXAMPLES_WANTED = 2;
export function needsExamples(word, children = []) {
  return children.filter(c => c.subtype === 'phrase' || c.subtype === 'sentence').length < EXAMPLES_WANTED;
}

// words: word entries; childrenOf(id) → their current children. Returns the new child entries (not saved).
export async function writeAIExamples({ provider, apiKey, language, words, childrenOf, onProgress }) {
  const results = await generateExamplesBatch(provider, apiKey, language, words.map(w => ({ hangul: w.hangul, meaning: w.meaning })), { onChunk: onProgress });
  const out = [];
  words.forEach((w, i) => {
    const r = results[i] || {};
    const have = new Set((childrenOf(w.id) || []).map(c => c.hangul.trim()));
    const add = (subtype) => (item) => {
      const ko = String(item?.hangul || '').trim();
      if (!ko || have.has(ko) || ko === w.hangul.trim()) return;
      have.add(ko);
      out.push(createEntry({ type: 'child', subtype, parent_id: w.id, hangul: ko, meaning: String(item.meaning || '').trim(), part_of_speech: 'expression', tags: [...new Set([...(w.tags || []), 'ai'])] }));
    };
    (r.phrases || []).slice(0, 1).forEach(add('phrase'));
    (r.sentences || []).slice(0, 2).forEach(add('sentence'));
  });
  return out;
}

export const summarize = (cards) => {
  const p = cards.filter(c => c.subtype === 'phrase').length, s = cards.length - p;
  const words = new Set(cards.map(c => c.parent_id)).size;
  return `Added ${p} ${p === 1 ? 'phrase' : 'phrases'} and ${s} ${s === 1 ? 'sentence' : 'sentences'} to ${words} ${words === 1 ? 'word' : 'words'}`;
};
