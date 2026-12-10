import React, { useState, useMemo } from 'react';
import SessionTop from './SessionTop';
import KrInput from './KrInput';
import SpeakButton from '../../components/SpeakButton';
import { shuffle } from '../../lib/utils';
import { useLanguage } from '../../contexts/LanguageContext';

const PUNCT = /^[\s"'“”‘’(.,!?…)]+|[\s"'“”‘’(.,!?…)]+$/g;
const clean = (s) => (s || '').replace(PUNCT, '');

// Finds the part of the sentence to cut out: the word itself (학교 in 학교에 가요), one of its saved
// verb forms (먹었어요), or a word built on the verb stem (먹다 → 먹어요). Returns null when the sentence
// doesn't contain the word in a form we can find, so it is never asked as a gap.
export function findGap(sentence, word, forms = []) {
  const text = sentence.hangul;
  const candidates = [...forms.map(f => f.hangul), word.hangul].filter(Boolean).sort((a, b) => b.length - a.length);
  for (const c of candidates) {
    const at = text.indexOf(c);
    if (at >= 0) return { before: text.slice(0, at), answer: c, after: text.slice(at + c.length) };
  }
  const stem = word.hangul.endsWith('다') && word.hangul.length > 1 ? word.hangul.slice(0, -1) : null;
  if (stem) {
    const tokens = text.split(/(\s+)/);
    const i = tokens.findIndex(t => clean(t).startsWith(stem));
    if (i >= 0) {
      const token = clean(tokens[i]);
      const at = tokens.slice(0, i).join('').length + tokens[i].indexOf(token);
      return { before: text.slice(0, at), answer: token, after: text.slice(at + token.length) };
    }
  }
  return null;
}

function buildQuestions(allEntries) {
  const wordMap = new Map(allEntries.filter(e => e.type === 'word').map(e => [e.id, e]));
  const formsOf = (id) => allEntries.filter(e => e.parent_id === id && e.subtype === 'conjugation');
  const sentences = shuffle(allEntries.filter(e => e.subtype === 'sentence' && e.parent_id && e.hangul));
  const pool = allEntries.filter(e => e.type === 'word' && e.hangul);

  return sentences.map(sent => {
    const word = wordMap.get(sent.parent_id);
    if (!word?.hangul) return null;
    const gap = findGap(sent, word, formsOf(word.id));
    if (!gap) return null;
    // Options are other words of the same kind where possible, so the right one isn't obvious by shape.
    const same = pool.filter(w => w.id !== word.id && w.hangul !== gap.answer && w.part_of_speech === word.part_of_speech);
    const others = pool.filter(w => w.id !== word.id && w.hangul !== gap.answer && w.part_of_speech !== word.part_of_speech);
    const distractors = [...shuffle(same), ...shuffle(others)].slice(0, 3).map(w => w.hangul);
    const options = distractors.length >= 2 ? shuffle([gap.answer, ...distractors]) : null;
    return { sent, word, gap, options };
  }).filter(Boolean);
}

export default function FillInSentence({ allEntries, limit, onExit }) {
  const { language } = useLanguage();
  const questions = useMemo(() => buildQuestions(allEntries).slice(0, limit || undefined), [allEntries, limit]);
  const [idx, setIdx] = useState(0);
  const [typed, setTyped] = useState('');
  const [result, setResult] = useState(null); // null while answering, then { ok, given }
  const [showOptions, setShowOptions] = useState(false);
  const [showTranslation, setShowTranslation] = useState(false);
  const [score, setScore] = useState(0);

  if (questions.length === 0) {
    return (
      <>
        <SessionTop title="Fill in the blank" onExit={onExit} />
        <div className="ks-card ks-pr-qcard ks-pr-qempty">
          <h3>No sentences to practise yet</h3>
          <p>Add example sentences that use your words (open a word, then add a sentence).</p>
          <button className="ks-btn" onClick={onExit}>Back to Practice</button>
        </div>
      </>
    );
  }

  if (idx >= questions.length) {
    const pct = Math.round((score / questions.length) * 100);
    return (
      <>
        <SessionTop title="Fill in the blank" onExit={onExit} done={questions.length} total={questions.length} />
        <div className="ks-card ks-pr-qcard ks-pr-qempty">
          <div className="ks-pr-qscore">{pct}%</div>
          <p>{score} of {questions.length} right on the first try.</p>
          <button className="ks-btn" onClick={onExit}>Back to Practice</button>
        </div>
      </>
    );
  }

  const q = questions[idx];
  const answer = (given) => {
    if (result) return;
    const ok = clean(given) === q.gap.answer;
    if (ok) setScore(s => s + 1);
    setResult({ ok, given });
  };
  const next = () => { setResult(null); setTyped(''); setShowOptions(false); setShowTranslation(false); setIdx(i => i + 1); };

  return (
    <>
      <SessionTop title="Fill in the blank" onExit={onExit} done={idx} total={questions.length} />
      <div className="ks-card ks-pr-qcard">
        <div className="ks-pr-qlbl">Type the missing word</div>
        <p className="ks-kr ks-pr-sent">
          {q.gap.before}
          <span className={`ks-pr-gap${result ? (result.ok ? ' ok' : ' no') : ''}`}>{result ? q.gap.answer : ' '}</span>
          {q.gap.after}
        </p>
        {showTranslation || result
          ? <p className="ks-pr-trans">{q.sent.meaning}</p>
          : q.sent.meaning && <button className="ks-pr-textbtn" onClick={() => setShowTranslation(true)}>Show translation</button>}

        {!result && (
          <>
            <KrInput value={typed} onChange={setTyped} onEnter={() => typed.trim() && answer(typed)} placeholder={`missing ${language} word…`} ariaLabel="Missing word" />
            <div className="ks-pr-btnrow">
              <button className="ks-btn" disabled={!typed.trim()} onClick={() => answer(typed)}>Check</button>
              {q.options && !showOptions && <button className="ks-btn-ghost" onClick={() => setShowOptions(true)}>Show options</button>}
            </div>
            {showOptions && (
              <div className="ks-test-options ks-pr-opts2">
                {q.options.map(o => <button key={o} className="ks-test-option kr" onClick={() => answer(o)}>{o}</button>)}
              </div>
            )}
          </>
        )}

        {result && (
          <div className={`ks-pr-verdict ${result.ok ? 'ok' : 'no'}`} role="status">
            <SpeakButton text={q.sent.hangul} />
            <span>
              {result.ok ? 'Correct.' : <>The missing word is <b className="ks-kr">{q.gap.answer}</b>.</>}
              {q.gap.answer !== q.word.hangul && <> A form of <span className="ks-kr">{q.word.hangul}</span>{q.word.meaning ? ` · ${q.word.meaning}` : ''}.</>}
            </span>
          </div>
        )}
      </div>
      {result && (
        <div className="ks-pr-btnrow center">
          <button className="ks-btn" autoFocus onClick={next}>{idx + 1 >= questions.length ? 'See results' : 'Next'}</button>
        </div>
      )}
    </>
  );
}
