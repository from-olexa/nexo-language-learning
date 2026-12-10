import React, { useState, useMemo } from 'react';
import SessionTop from './SessionTop';
import KrInput from './KrInput';
import SpeakButton from '../../components/SpeakButton';
import { shuffle } from '../../lib/utils';

function buildQuestions(allEntries) {
  const wordMap = new Map(allEntries.filter(e => e.type === 'word').map(e => [e.id, e]));
  const conjugations = allEntries.filter(e => e.subtype === 'conjugation' && e.parent_id && e.hangul && e.meaning);
  if (conjugations.length === 0) return [];

  const allForms = conjugations.map(c => c.hangul);

  return shuffle(conjugations).map(conj => {
    const parent = wordMap.get(conj.parent_id);
    if (!parent) return null;
    const distractors = shuffle(allForms.filter(h => h !== conj.hangul)).slice(0, 3);
    const mode = distractors.length >= 3 ? 'mc' : 'type';
    const options = mode === 'mc' ? shuffle([conj.hangul, ...distractors]) : null;
    return { parent, conjugation: conj, mode, options };
  }).filter(Boolean);
}

export default function ConjugationDrill({ allEntries, limit, onExit }) {
  const questions = useMemo(() => buildQuestions(allEntries).slice(0, limit || undefined), [allEntries, limit]);
  const [idx, setIdx] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const [selected, setSelected] = useState(null);
  const [typed, setTyped] = useState('');
  const [score, setScore] = useState(0);

  if (questions.length === 0) {
    return (
      <>
        <SessionTop title="Conjugation drill" onExit={onExit} />
        <div className="ks-card ks-empty" style={{ padding: '60px 20px' }}>
          <p style={{ marginBottom: 8 }}>No conjugation data yet.</p>
          <p style={{ fontSize: 13, color: 'var(--text-3)', margin: 0 }}>
            Open a verb in Vocabulary → Edit, then add conjugation forms in the "Conjugation forms" section.
          </p>
        </div>
      </>
    );
  }

  if (idx >= questions.length) {
    const pct = Math.round((score / questions.length) * 100);
    return (
      <>
        <SessionTop title="Conjugation drill" onExit={onExit} />
        <div className="ks-card ks-pr-qcard ks-pr-qempty">
          <div className="ks-pr-qscore">{pct}%</div>
          <p>{score} of {questions.length} correct.</p>
          <button className="ks-btn" onClick={onExit}>Back to Practice</button>
        </div>
      </>
    );
  }

  const q = questions[idx];

  const submit = (answer) => {
    if (answer === q.conjugation.hangul) setScore(s => s + 1);
    setSubmitted(true);
  };

  const next = () => { setSubmitted(false); setSelected(null); setTyped(''); setIdx(i => i + 1); };

  return (
    <>
      <SessionTop title="Conjugation drill" onExit={onExit} done={idx} total={questions.length} />
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
        <span style={{ fontSize: 13, color: 'var(--text-3)', fontWeight: 600 }}>{idx + 1} / {questions.length}</span>
        <span style={{ fontSize: 13, color: 'var(--t-good)', fontWeight: 600 }}>{score} correct</span>
      </div>

      <div className="ks-test-q ks-pr-qcard">
        <div style={{ fontSize: 13, color: 'var(--text-2)', marginBottom: 14 }}>
          Conjugate this verb / adjective:
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 6 }}>
          <div className="ks-kr" style={{ fontSize: 30, fontWeight: 700 }}>{q.parent.hangul}</div>
          <SpeakButton text={q.parent.hangul} />
        </div>
        <div style={{ fontSize: 14, color: 'var(--text-2)', marginBottom: 14 }}>{q.parent.meaning}</div>

        <div className="ks-pr-target">
          <span>Target form</span>
          <b>{q.conjugation.meaning}</b>
        </div>

        {submitted && (
          <div className="ks-pr-solution">
            <SpeakButton text={q.conjugation.hangul} />
            <div>
              <div className="ks-pr-solution-l">Correct answer</div>
              <span className="ks-kr">{q.conjugation.hangul}</span>
            </div>
          </div>
        )}

        {q.mode === 'mc' && (
          <div className="ks-test-options">
            {q.options.map((form, i) => {
              const isSelected = selected === i;
              const isCorrect = submitted && form === q.conjugation.hangul;
              const isWrong = submitted && isSelected && form !== q.conjugation.hangul;
              return (
                <button key={i} className={`ks-test-option kr ${isSelected && !submitted ? 'selected' : ''} ${isCorrect ? 'correct' : ''} ${isWrong ? 'wrong' : ''}`}
                  onClick={() => { if (submitted) return; setSelected(i); submit(form); }}>
                  {form}
                </button>
              );
            })}
          </div>
        )}

        {q.mode === 'type' && (
          <div>
            <KrInput value={typed} onChange={setTyped} placeholder="type the conjugated form…" disabled={submitted}
              onEnter={() => { if (!submitted && typed.trim()) submit(typed.trim()); }} />
            {submitted && <div className={`ks-pr-verdict ${typed.trim() === q.conjugation.hangul ? 'ok' : 'no'}`} role="status">
              {typed.trim() === q.conjugation.hangul ? 'Correct' : 'Not quite'}
            </div>}
            {!submitted && <div className="ks-pr-btnrow"><button className="ks-btn" disabled={!typed.trim()}
              onClick={() => submit(typed.trim())}>Check</button></div>}
          </div>
        )}
      </div>

      {submitted && (
        <div style={{ marginTop: 16, textAlign: 'center' }}>
          <button className="ks-btn" onClick={next}>{idx + 1 >= questions.length ? 'See results' : 'Next →'}</button>
        </div>
      )}
    </>
  );
}
