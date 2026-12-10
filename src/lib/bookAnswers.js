// Exercise text from an imported book (see private-books/): plain text with two kinds of blanks.
//   [[answer|alternative]]   a typed blank; "(x)" inside an answer is optional
//   {{a|b|c=b}}              a pick-one blank: options a, b, c; the correct one after "="

const BLANK = /\[\[(.+?)\]\]|\{\{(.+?)\}\}/g;

// Splits item text into strings and blank objects: { kind: 'type', answers } or { kind: 'pick', options, answer }.
export function parseItem(text) {
  const parts = [];
  let last = 0;
  for (const m of text.matchAll(BLANK)) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    if (m[1] !== undefined) {
      parts.push({ kind: 'type', answers: m[1].split('|').flatMap(expandOptional) });
    } else {
      const [opts, answer] = m[2].split('=');
      parts.push({ kind: 'pick', options: opts.split('|'), answer });
    }
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

// "히엔 씨(의) 휴대폰이에요" → ["히엔 씨의 휴대폰이에요", "히엔 씨 휴대폰이에요"]
export function expandOptional(pattern) {
  const m = pattern.match(/\(([^()]*)\)/);
  if (!m) return [pattern.replace(/\s+/g, ' ').trim()];
  const head = pattern.slice(0, m.index), tail = pattern.slice(m.index + m[0].length);
  return [...expandOptional(head + m[1] + tail), ...expandOptional(head + tail)];
}

// Turns what the learner typed (and each accepted answer) into a form that can be compared.
// Spaces inside the answer are kept on purpose: checkAnswer reports a spacing-only difference separately.
export function normalizeAnswer(text) {
  return text
    .normalize('NFC')                         // the same Hangul can arrive as separate jamo from some keyboards
    .replace(/[“”«»„]/g, '"').replace(/[‘’]/g, "'")
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[\s.。,!?…~]+$/u, '');          // a full stop or question mark typed after the blank is not part of it
}

// 'right' | 'spacing' (right letters, wrong spaces: the book teaches 잘 못해요 vs 잘못해요) | 'wrong' | 'empty'
export function checkAnswer(input, answers) {
  if (!input || !input.trim()) return 'empty';
  const typed = normalizeAnswer(input);
  if (answers.some(a => normalizeAnswer(a) === typed)) return 'right';
  const squash = s => normalizeAnswer(s).replace(/\s/g, '');
  if (answers.some(a => squash(a) === squash(input))) return 'spacing';
  return 'wrong';
}

// An exercise's items, each split into cells (table rows are "cell | cell"; other items have one cell)
// and each cell into strings and blanks. The list numbers items itself, so a leading "1." or "2)"
// copied from the book is dropped. Blank keys are `${item}-${cell}-${part}`.
export function exerciseItems(ex) {
  return (ex.items || []).map(it => {
    const text = ex.table ? it.text : it.text.replace(/^\s*\d+\s*[.)]\s+/, '');
    return { ...it, cells: (ex.table ? text.split(' | ') : [text]).map(parseItem) };
  });
}

// What a blank key refers to, for the mistakes summary: the expected answer and the text around it.
export function describeBlank(ex, key) {
  if (key.startsWith('c')) {
    const c = ex.choices?.[Number(key.slice(1))];
    return c && { answer: c.answer.map(a => c.options[a]).join(', '), context: c.q };
  }
  const [i, c, j] = key.split('-').map(Number);
  const cell = exerciseItems(ex)[i]?.cells[c];
  const part = cell?.[j];
  if (!part || typeof part === 'string') return null;
  const fill = (p) => (p.kind === 'pick' ? p.answer : p.answers[0]);
  const context = cell.map((p, k) => (typeof p === 'string' ? p : k === j ? '___' : fill(p))).join('').trim();
  return { answer: fill(part), context };
}
