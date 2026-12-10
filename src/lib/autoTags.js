// Tags Nexo adds by itself. Question words are spread over several parts of speech (pronoun, adverb,
// determiner…), so a shared tag lets them be practised together. Korean only.
export const QUESTION_TAG = 'question-words';
const QUESTION_WORDS = new Set([
  '뭐', '무엇', '뭘', '누구', '누가', '어디', '언제', '얼마', '얼마나', '왜', '어떻게',
  '몇', '무슨', '어떤', '어느', '어떻다', '어때요', '어떡하다',
]);
const bare = (s) => String(s || '').replace(/[?？.!\s]/g, '');
export const isQuestionWord = (e) => e.type === 'word' && QUESTION_WORDS.has(bare(e.hangul));

// Words that should carry the tag but don't yet, with the tag added (empty when nothing to change).
export function missingAutoTags(entries, language) {
  if (language !== 'Korean') return [];
  return entries.filter(e => isQuestionWord(e) && !(e.tags || []).includes(QUESTION_TAG))
    .map(e => ({ ...e, tags: [...(e.tags || []), QUESTION_TAG] }));
}
