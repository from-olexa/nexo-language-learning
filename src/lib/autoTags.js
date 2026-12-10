// Things Nexo sets by itself. Korean question words (뭐, 어디, 왜…) get the "question" type and the
// "question-words" tag, so they can be found and practised together. Each word is set up once
// (auto_q marks it), so a type the learner picks later is never changed back. Korean only.
export const QUESTION_TAG = 'question-words';
const QUESTION_WORDS = new Set([
  '뭐', '무엇', '뭘', '누구', '누가', '어디', '언제', '얼마', '얼마나', '왜', '어떻게',
  '몇', '무슨', '어떤', '어느', '어떻다', '어때요', '어떡하다',
]);
const bare = (s) => String(s || '').replace(/[?？.!\s]/g, '');
export const isQuestionWord = (e) => e.type === 'word' && QUESTION_WORDS.has(bare(e.hangul));

// Words to set up, already changed (empty when nothing to do).
export function missingAutoTags(entries, language) {
  if (language !== 'Korean') return [];
  return entries.filter(e => isQuestionWord(e) && !e.auto_q).map(e => ({
    ...e,
    tags: (e.tags || []).includes(QUESTION_TAG) ? e.tags : [...(e.tags || []), QUESTION_TAG],
    // 어떻다 / 어떡하다 stay adjective / verb: their conjugated forms depend on it.
    part_of_speech: /다$/.test(bare(e.hangul)) ? e.part_of_speech : 'question',
    auto_q: true,
  }));
}
