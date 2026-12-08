import React, { useState } from 'react';
import PageHeader from '../../components/PageHeader';
import { shuffle, disambiguationHint } from '../../lib/utils';
import { useLanguage } from '../../contexts/LanguageContext';

function buildTest(items, allItems, language) {
  const questions = [];
  const distractorPool = allItems.filter(e => e.meaning && e.hangul);
  const hangulCounts = new Map();
  allItems.filter(e => e.type === 'word').forEach(e => hangulCounts.set(e.hangul, (hangulCounts.get(e.hangul) || 0) + 1));
  const ambiguous = new Set([...hangulCounts.entries()].filter(([, c]) => c > 1).map(([h]) => h));

  items.forEach(item => {
    const r = Math.random();
    if (r < 0.4) {
      const wrongs = shuffle(distractorPool.filter(x => x.id !== item.id && x.meaning !== item.meaning)).slice(0, 3);
      if (wrongs.length < 3) return;
      const options = shuffle([
        { value: item.meaning, display: item.meaning, isKr: false },
        ...wrongs.map(w => ({ value: w.meaning, display: w.meaning, isKr: false })),
      ]);
      questions.push({ itemId: item.id, kind: 'mc', kindLabel: 'Multiple choice', prompt: 'What does this mean?', promptDisplay: item.hangul, promptKr: true, hint: ambiguous.has(item.hangul) ? disambiguationHint(item) : null, options, correctValue: item.meaning, correctDisplay: item.meaning, check: (v) => v === item.meaning });
    } else if (r < 0.75) {
      const wrongs = shuffle(distractorPool.filter(x => x.id !== item.id && x.hangul !== item.hangul)).slice(0, 3);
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
      const otherMeaning = shuffle(distractorPool.filter(x => x.meaning !== item.meaning))[0]?.meaning;
      if (!otherMeaning) return;
      const shown = flip ? otherMeaning : item.meaning;
      const isTrue = !flip;
      questions.push({ itemId: item.id, kind: 'tf', kindLabel: 'True or False', prompt: `Does "${item.hangul}" mean "${shown}"?`, promptDisplay: item.hangul, promptKr: true, hint: ambiguous.has(item.hangul) ? disambiguationHint(item) : null, correctValue: isTrue, correctDisplay: isTrue ? 'True' : 'False', check: (v) => v === isTrue });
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
  const [finished, setFinished] = useState(false);

  if (finished) {
    if (!questions.length) return (
      <>
        <PageHeader title="Test results" right={<button className="ks-btn-ghost" onClick={onExit}>← Done</button>} />
        <div className="ks-card ks-empty" style={{ padding: '60px 20px' }}>Not enough variety to build questions. Add more words.</div>
      </>
    );
    const correctCount = Object.values(answers).filter(a => a.correct).length;
    const pct = Math.round((correctCount / questions.length) * 100);
    return (
      <>
        <PageHeader title="Test results" right={<button className="ks-btn-ghost" onClick={onExit}>← Done</button>} />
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
                  <div style={{ fontSize: 13, color: 'var(--text-2)' }}>Q{i + 1}: {q.prompt}</div>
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
        <PageHeader title="Test" right={<button className="ks-btn-ghost" onClick={onExit}>← Exit</button>} />
        <div className="ks-card ks-empty" style={{ padding: '40px 20px' }}>No questions could be generated.</div>
      </>
    );
  }

  const submit = (userAnswer, userDisplay) => {
    const correct = q.check(userAnswer);
    if (!correct && onMiss && q.itemId) onMiss(q.itemId);
    setAnswers(a => ({ ...a, [idx]: { correct, userDisplay, userAnswer } }));
    setSubmitted(true);
  };

  const next = () => {
    setSubmitted(false); setTyped('');
    if (idx + 1 >= questions.length) setFinished(true);
    else setIdx(i => i + 1);
  };

  return (
    <>
      <PageHeader title="Test" right={<button className="ks-btn-ghost" onClick={onExit}>← Exit</button>} />
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <span style={{ fontSize: 13, color: 'var(--text-3)', fontWeight: 600 }}>Q{idx + 1} / {questions.length}</span>
        <span style={{ fontSize: 11, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: 0.05, fontWeight: 600 }}>{q.kindLabel}</span>
      </div>
      <div className="ks-progress" style={{ marginBottom: 16 }}>
        <div className="ks-progress-bar" style={{ width: `${Math.round((idx / questions.length) * 100)}%` }} />
      </div>

      <div className="ks-test-q">
        <div style={{ fontSize: 14, color: 'var(--text-2)', marginBottom: 8 }}>{q.prompt}</div>
        <div className={q.promptKr ? 'ks-kr' : ''} style={{ fontSize: q.promptKr ? 28 : 20, fontWeight: 600 }}>{q.promptDisplay}</div>
        {q.promptKr && q.hint && (
          <div style={{ fontSize: 12, color: 'var(--text-3)', marginTop: 6, fontStyle: 'italic' }}>· {q.hint}</div>
        )}

        {q.kind === 'mc' && (
          <div className="ks-test-options">
            {q.options.map((opt, i) => {
              const a = answers[idx];
              const isSelected = a?.userAnswer === opt.value;
              const isCorrect = submitted && opt.value === q.correctValue;
              const isWrong = submitted && isSelected && !isCorrect;
              return (
                <button key={i} className={`ks-test-option ${opt.isKr ? 'kr' : ''} ${isSelected && !submitted ? 'selected' : ''} ${isCorrect ? 'correct' : ''} ${isWrong ? 'wrong' : ''}`} onClick={() => !submitted && submit(opt.value, opt.display)}>
                  {opt.display}
                </button>
              );
            })}
          </div>
        )}

        {q.kind === 'type' && (
          <div style={{ marginTop: 18 }}>
            <input className="ks-input ks-kr-input" value={typed} onChange={e => setTyped(e.target.value)} placeholder={`type the ${language}…`} lang="ko" disabled={submitted}
              onKeyDown={e => { if (e.key === 'Enter' && !submitted && typed.trim()) submit(typed.trim(), typed.trim()); }} autoFocus />
            {submitted && (
              <div style={{ marginTop: 10, fontSize: 13, color: answers[idx]?.correct ? 'var(--green)' : 'var(--red)' }}>
                {answers[idx]?.correct ? '✓ Correct' : `✗ Answer: ${q.correctDisplay}`}
              </div>
            )}
            {!submitted && <button className="ks-btn" style={{ marginTop: 12 }} onClick={() => typed.trim() && submit(typed.trim(), typed.trim())} disabled={!typed.trim()}>Submit</button>}
          </div>
        )}

        {q.kind === 'tf' && (
          <div className="ks-test-options">
            {['True', 'False'].map(label => {
              const value = label === 'True';
              const a = answers[idx];
              const isSelected = a?.userAnswer === value;
              const isCorrect = submitted && value === q.correctValue;
              const isWrong = submitted && isSelected && !isCorrect;
              return (
                <button key={label} className={`ks-test-option ${isSelected && !submitted ? 'selected' : ''} ${isCorrect ? 'correct' : ''} ${isWrong ? 'wrong' : ''}`} onClick={() => !submitted && submit(value, label)}>
                  {label}
                </button>
              );
            })}
          </div>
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
