import React, { useState, useMemo } from 'react';
import PageHeader from '../../components/PageHeader';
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

export default function ConjugationDrill({ allEntries, onExit }) {
  const questions = useMemo(() => buildQuestions(allEntries), [allEntries]);
  const [idx, setIdx] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const [selected, setSelected] = useState(null);
  const [typed, setTyped] = useState('');
  const [score, setScore] = useState(0);

  if (questions.length === 0) {
    return (
      <>
        <PageHeader title="Conjugation Drill" right={<button className="ks-btn-ghost" onClick={onExit}>← Back</button>} />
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
        <PageHeader title="Conjugation Drill" right={<button className="ks-btn-ghost" onClick={onExit}>← Done</button>} />
        <div className="ks-card ks-empty" style={{ padding: '60px 20px' }}>
          <div className="ks-display ks-kr" style={{ fontSize: 48, color: 'var(--accent)', marginBottom: 8, fontWeight: 300 }}>완료</div>
          <p className="ks-display" style={{ fontSize: 22, margin: '0 0 6px' }}>Session complete</p>
          <p style={{ color: 'var(--text-2)', margin: '0 0 20px', fontSize: 15 }}>{score} / {questions.length} correct — {pct}%</p>
          <button className="ks-btn" onClick={onExit}>Back to practice</button>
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
      <PageHeader title="Conjugation Drill" right={<button className="ks-btn-ghost" onClick={onExit}>← Exit</button>} />
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
        <span style={{ fontSize: 13, color: 'var(--text-3)', fontWeight: 600 }}>{idx + 1} / {questions.length}</span>
        <span style={{ fontSize: 13, color: 'var(--green)', fontWeight: 600 }}>{score} correct</span>
      </div>
      <div className="ks-progress" style={{ marginBottom: 16 }}>
        <div className="ks-progress-bar" style={{ width: `${(idx / questions.length) * 100}%` }} />
      </div>

      <div className="ks-test-q">
        <div style={{ fontSize: 13, color: 'var(--text-2)', marginBottom: 14 }}>
          Conjugate this verb / adjective:
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 6 }}>
          <div className="ks-kr" style={{ fontSize: 30, fontWeight: 700 }}>{q.parent.hangul}</div>
          <SpeakButton text={q.parent.hangul} />
        </div>
        <div style={{ fontSize: 14, color: 'var(--text-2)', marginBottom: 14 }}>{q.parent.meaning}</div>

        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '8px 14px', borderRadius: 8, background: 'var(--accent-soft)', marginBottom: 18 }}>
          <span style={{ fontSize: 12, color: 'var(--text-3)' }}>Target form:</span>
          <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--accent)' }}>{q.conjugation.meaning}</span>
        </div>

        {submitted && (
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 14, padding: '10px 14px', borderRadius: 8, background: 'var(--surface-2)', border: '1px solid var(--border)' }}>
            <SpeakButton text={q.conjugation.hangul} />
            <div>
              <div style={{ fontSize: 11, color: 'var(--text-3)', marginBottom: 2 }}>Correct answer</div>
              <span className="ks-kr" style={{ fontSize: 20, fontWeight: 700, color: 'var(--accent)' }}>{q.conjugation.hangul}</span>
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
            <input className="ks-input ks-kr-input" value={typed} onChange={e => setTyped(e.target.value)}
              placeholder="type the conjugated form…" disabled={submitted} lang="ko" autoFocus
              onKeyDown={e => { if (e.key === 'Enter' && !submitted && typed.trim()) submit(typed.trim()); }}
            />
            {submitted && <div style={{ marginTop: 8, fontSize: 13, color: typed.trim() === q.conjugation.hangul ? 'var(--green)' : 'var(--red)' }}>
              {typed.trim() === q.conjugation.hangul ? '✓ Correct!' : `✗ Answer: ${q.conjugation.hangul}`}
            </div>}
            {!submitted && <button className="ks-btn" style={{ marginTop: 10 }} disabled={!typed.trim()}
              onClick={() => submit(typed.trim())}>Submit</button>}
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
