import React, { useState } from 'react';
import SessionTop from './SessionTop';
import KrInput from './KrInput';
import { shuffle, disambiguationHint } from '../../lib/utils';
import { useLanguage } from '../../contexts/LanguageContext';

// What an entry is, for picking look-alike wrong answers: a word (by its type: verb, noun…), a phrase or a sentence.
const kindOf = (e) => (e.type === 'word' ? 'word' : e.subtype || 'phrase');

// Three wrong answers that look like the right one: the same kind and, for words, the same type first
// (a verb gets verbs, a sentence gets sentences), then the same kind, then anything, so the answer
// can't be guessed by its shape. `differs` drops entries that would also be right.
function pickWrongs(item, pool, differs, n = 3) {
  const kind = kindOf(item), pos = item.part_of_speech || '';
  const ok = shuffle(pool.filter(x => x.id !== item.id && differs(x)));
  const sameKind = ok.filter(x => kindOf(x) === kind);
  const tiers = [
    kind === 'word' && pos ? sameKind.filter(x => x.part_of_speech === pos) : [],
    sameKind,
    ok,
  ];
  // The tiers overlap, and two entries can share a spelling or a meaning: each option must read differently.
  const out = [], seen = new Set(['h' + item.hangul, 'm' + item.meaning]);
  for (const tier of tiers) for (const x of tier) {
    if (out.length === n) return out;
    if (seen.has('h' + x.hangul) || seen.has('m' + x.meaning)) continue;
    seen.add('h' + x.hangul); seen.add('m' + x.meaning); out.push(x);
  }
  return out;
}

function buildTest(items, allItems, language) {
  const questions = [];
  const distractorPool = allItems.filter(e => e.meaning && e.hangul);
  const hangulCounts = new Map();
  allItems.filter(e => e.type === 'word').forEach(e => hangulCounts.set(e.hangul, (hangulCounts.get(e.hangul) || 0) + 1));
  const ambiguous = new Set([...hangulCounts.entries()].filter(([, c]) => c > 1).map(([h]) => h));

  items.forEach(item => {
    const r = Math.random();
    if (r < 0.4) {
      const wrongs = pickWrongs(item, distractorPool, x => x.meaning !== item.meaning);
      if (wrongs.length < 3) return;
      const options = shuffle([
        { value: item.meaning, display: item.meaning, isKr: false },
        ...wrongs.map(w => ({ value: w.meaning, display: w.meaning, isKr: false })),
      ]);
      questions.push({ itemId: item.id, kind: 'mc', kindLabel: 'Multiple choice', prompt: 'What does this mean?', promptDisplay: item.hangul, promptKr: true, hint: ambiguous.has(item.hangul) ? disambiguationHint(item) : null, options, correctValue: item.meaning, correctDisplay: item.meaning, check: (v) => v === item.meaning });
    } else if (r < 0.75) {
      const wrongs = pickWrongs(item, distractorPool, x => x.hangul !== item.hangul);
      if (wrongs.length < 3) return;
      const options = shuffle([
        { value: item.hangul, display: item.hangul, isKr: true },
        ...wrongs.map(w => ({ value: w.hangul, display: w.hangul, isKr: true })),
      ]);
      questions.push({ itemId: item.id, kind: 'mc', kindLabel: 'Multiple choice', prompt: `Which is the ${language}?`, promptDisplay: item.meaning, promptKr: false, options, correctValue: item.hangul, correctDisplay: item.hangul, check: (v) => v === item.hangul });
    } else if (r < 0.9) {
      questions.push({ itemId: item.id, kind: 'type', kindLabel: `Type the ${language}`, prompt: `Type the ${language} for:`, promptDisplay: item.meaning, promptKr: false, correctValue: item.hangul, correctDisplay: item.hangul, check: (v) => v.trim() === item.hangul.trim() });
    } else {
      const flip = Math.random() < 0.5;
      const otherMeaning = pickWrongs(item, distractorPool, x => x.meaning !== item.meaning, 1)[0]?.meaning;
      if (!otherMeaning) return;
      const shown = flip ? otherMeaning : item.meaning;
      const isTrue = !flip;
      questions.push({ itemId: item.id, kind: 'tf', kindLabel: 'True or False', prompt: `Does "${item.hangul}" mean "${shown}"?`, promptDisplay: item.hangul, promptKr: true, shown, hint: ambiguous.has(item.hangul) ? disambiguationHint(item) : null, correctValue: isTrue, correctDisplay: isTrue ? 'True' : 'False', check: (v) => v === isTrue });
    }
  });

  return questions;
}

export default function TestSession({ items, allItems, onExit, onMiss }) {
  const { language } = useLanguage();
  // useState lazy init: questions are built once at mount so onMiss entry updates
  // don't trigger a reshuffle mid-session.
  const [questions] = useState(() => buildTest(items, allItems, language));
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState({});
  const [typed, setTyped] = useState('');
  const [submitted, setSubmitted] = useState(false);
  // Options already tried and wrong on this question. A wrong pick doesn't reveal the answer:
  // the learner keeps choosing until they find it. Only the first try counts for the score.
  const [tried, setTried] = useState([]);
  const [typedWrong, setTypedWrong] = useState(false);
  const [finished, setFinished] = useState(false);

  if (finished) {
    if (!questions.length) return (
      <>
        <SessionTop title="Quiz results" onExit={onExit} />
        <div className="ks-card ks-empty" style={{ padding: '60px 20px' }}>Not enough variety to build questions. Add more words.</div>
      </>
    );
    const correctCount = Object.values(answers).filter(a => a.correct).length;
    const pct = Math.round((correctCount / questions.length) * 100);
    return (
      <>
        <SessionTop title="Quiz results" onExit={onExit} />
        <div className="ks-card" style={{ padding: 32, textAlign: 'center' }}>
          <div className="ks-display" style={{ fontSize: 56, color: pct >= 70 ? 'var(--green)' : 'var(--amber)', fontWeight: 400 }}>{pct}%</div>
          <div style={{ fontSize: 15, color: 'var(--text-2)', marginTop: 6 }}>{correctCount} / {questions.length} correct</div>
        </div>
        <div className="ks-card" style={{ marginTop: 16, overflow: 'hidden' }}>
          {questions.map((q, i) => {
            const a = answers[i];
            return (
              <div key={i} style={{ padding: '14px 18px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 12 }}>
                <span style={{ fontSize: 16, color: a?.correct ? 'var(--green)' : 'var(--red)' }}>{a?.correct ? '✓' : '✗'}</span>
                <div style={{ flex: 1 }}>
                  {/* What was asked about (the word or the English), not only the question type. True/false keeps its full question. */}
                  <div style={{ fontSize: 13, color: 'var(--text-3)' }}>Q{i + 1} · {q.kind === 'tf' ? 'True or false' : q.prompt.replace(/:$/, '')}</div>
                  <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--text)', marginTop: 2 }}>
                    <span className={q.promptKr ? 'ks-kr' : ''}>{q.promptDisplay}</span>
                    {q.kind === 'tf' && <span style={{ fontWeight: 400, color: 'var(--text-2)' }}> = {q.shown}?</span>}
                  </div>
                  <div style={{ fontSize: 13, color: 'var(--text-3)', marginTop: 2 }}>
                    Correct: <span className="ks-kr" style={{ fontWeight: 500, color: 'var(--text)' }}>{q.correctDisplay}</span>
                    {!a?.correct && a?.userDisplay && <> · Your answer: <span style={{ color: 'var(--red)' }}>{a.userDisplay}</span></>}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        <div style={{ marginTop: 20, textAlign: 'center' }}>
          <button className="ks-btn" onClick={onExit}>Back to practice</button>
        </div>
      </>
    );
  }

  const q = questions[idx];
  if (!q) {
    return (
      <>
        <SessionTop title="Quiz" onExit={onExit} />
        <div className="ks-card ks-empty" style={{ padding: '40px 20px' }}>No questions could be generated.</div>
      </>
    );
  }

  const submit = (userAnswer, userDisplay) => {
    const correct = q.check(userAnswer);
    const first = !answers[idx];
    if (first) {
      if (!correct && onMiss && q.itemId) onMiss(q.itemId);
      setAnswers(a => ({ ...a, [idx]: { correct, userDisplay, userAnswer } }));
    }
    if (correct) { setSubmitted(true); return; }
    if (q.kind === 'type') setTypedWrong(true);
    else setTried(t => [...t, userAnswer]);
  };
  // Any question can be given up on ("I don't know"): the answer is shown and the question counts as missed.
  const giveUp = () => {
    if (!answers[idx]) {
      if (onMiss && q.itemId) onMiss(q.itemId);
      setAnswers(a => ({ ...a, [idx]: { correct: false, userDisplay: typed.trim() || 'skipped', userAnswer: typed.trim() } }));
    }
    setSubmitted(true);
  };

  const next = () => {
    setSubmitted(false); setTyped(''); setTried([]); setTypedWrong(false);
    if (idx + 1 >= questions.length) setFinished(true);
    else setIdx(i => i + 1);
  };

  return (
    <>
      <SessionTop title="Quiz" onExit={onExit} done={idx} total={questions.length} />
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <span style={{ fontSize: 13, color: 'var(--text-3)', fontWeight: 600 }}>Q{idx + 1} / {questions.length}</span>
        <span style={{ fontSize: 11, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: 0.05, fontWeight: 600 }}>{q.kindLabel}</span>
      </div>

      <div className="ks-test-q ks-pr-qcard">
        <div style={{ fontSize: 14, color: 'var(--text-2)', marginBottom: 8 }}>{q.prompt}</div>
        <div className={q.promptKr ? 'ks-kr' : ''} style={{ fontSize: q.promptKr ? 28 : 20, fontWeight: 600 }}>{q.promptDisplay}</div>
        {!submitted && tried.length > 0 && <div className="ks-pr-verdict no" role="status">Not that one. Try again.</div>}
        {q.promptKr && q.hint && (
          <div style={{ fontSize: 12, color: 'var(--text-3)', marginTop: 6, fontStyle: 'italic' }}>· {q.hint}</div>
        )}

        {q.kind === 'mc' && (
          <div className="ks-test-options">
            {q.options.map((opt, i) => {
              const isCorrect = submitted && opt.value === q.correctValue;
              const isWrong = tried.includes(opt.value);
              return (
                <button key={i} className={`ks-test-option ${opt.isKr ? 'kr' : ''} ${isCorrect ? 'correct' : ''} ${isWrong ? 'wrong' : ''}`} disabled={isWrong || submitted} aria-disabled={isWrong || submitted} onClick={() => submit(opt.value, opt.display)}>
                  {opt.display}
                </button>
              );
            })}
          </div>
        )}

        {q.kind === 'type' && (
          <div style={{ marginTop: 18 }}>
            <KrInput value={typed} onChange={v => { setTyped(v); setTypedWrong(false); }} placeholder={`type the ${language}…`} disabled={submitted}
              onEnter={() => { if (!submitted && typed.trim()) submit(typed.trim(), typed.trim()); }} />
            {submitted && (
              <div className={`ks-pr-verdict ${answers[idx]?.correct ? 'ok' : 'no'}`} role="status">
                {answers[idx]?.correct ? 'Correct' : <>Answer: <span className="ks-kr">{q.correctDisplay}</span></>}
              </div>
            )}
            {!submitted && typedWrong && <div className="ks-pr-verdict no" role="status">Not quite. Try again.</div>}
            {!submitted && (
              <div className="ks-pr-btnrow">
                <button className="ks-btn" onClick={() => typed.trim() && submit(typed.trim(), typed.trim())} disabled={!typed.trim()}>Check</button>
                <button className="ks-btn-ghost" onClick={giveUp}>{typedWrong ? 'Show answer' : 'I don’t know'}</button>
              </div>
            )}
          </div>
        )}

        {q.kind === 'tf' && (
          <div className="ks-test-options">
            {['True', 'False'].map(label => {
              const value = label === 'True';
              const isCorrect = submitted && value === q.correctValue;
              const isWrong = tried.includes(value);
              return (
                <button key={label} className={`ks-test-option ${isCorrect ? 'correct' : ''} ${isWrong ? 'wrong' : ''}`} disabled={isWrong || submitted} onClick={() => submit(value, label)}>
                  {label}
                </button>
              );
            })}
          </div>
        )}
        {q.kind !== 'type' && !submitted && (
          <div className="ks-pr-btnrow"><button className="ks-btn-ghost" onClick={giveUp}>I don’t know</button></div>
        )}
      </div>

      {submitted && (
        <div style={{ marginTop: 18, textAlign: 'center' }}>
          <button className="ks-btn" onClick={next}>{idx + 1 >= questions.length ? 'See results' : 'Next →'}</button>
        </div>
      )}
    </>
  );
}
