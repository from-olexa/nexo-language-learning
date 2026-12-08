import React, { useState, useMemo } from 'react';
import PageHeader from '../../components/PageHeader';
import SpeakButton from '../../components/SpeakButton';
import { shuffle } from '../../lib/utils';

export default function GrammarFillSession({ patterns, onExit }) {
  const questions = useMemo(() => {
    const pool = [];
    const allTargets = [];
    patterns.forEach(p => {
      (p.examples || []).forEach(ex => {
        if (ex.targetText && ex.korean.includes(ex.targetText)) {
          pool.push({ pattern: p, example: ex });
          allTargets.push(ex.targetText);
        }
      });
    });
    return shuffle(pool).map(({ pattern, example }) => {
      const blanked = example.korean.replace(example.targetText, '___');
      const distractors = shuffle(allTargets.filter(t => t !== example.targetText)).slice(0, 3);
      const mode = distractors.length >= 3 ? 'mc' : 'type';
      const options = mode === 'mc' ? shuffle([example.targetText, ...distractors]) : null;
      return { pattern, example, blanked, mode, options };
    });
  }, [patterns]);

  const [idx, setIdx] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const [selected, setSelected] = useState(null);
  const [typed, setTyped] = useState('');
  const [score, setScore] = useState(0);

  if (questions.length === 0) {
    return (
      <>
        <PageHeader title="Fill in Blank" right={<button className="ks-btn-ghost" onClick={onExit}>← Back</button>} />
        <div className="ks-card ks-empty" style={{ padding: '60px 20px' }}>
          <p style={{ marginBottom: 8 }}>No fill-in-blank examples yet.</p>
          <p style={{ fontSize: 13, color: 'var(--text-3)', margin: 0 }}>Add examples with a target text field when editing patterns.</p>
        </div>
      </>
    );
  }

  if (idx >= questions.length) {
    const pct = Math.round((score / questions.length) * 100);
    return (
      <>
        <PageHeader title="Fill in Blank" right={<button className="ks-btn-ghost" onClick={onExit}>← Done</button>} />
        <div className="ks-card ks-empty" style={{ padding: '60px 20px' }}>
          <div className="ks-display ks-kr" style={{ fontSize: 48, color: 'var(--accent)', marginBottom: 8, fontWeight: 300 }}>완료</div>
          <p className="ks-display" style={{ fontSize: 22, margin: '0 0 6px' }}>Session complete</p>
          <p style={{ color: 'var(--text-2)', margin: '0 0 20px', fontSize: 14 }}>{score} / {questions.length} correct — {pct}%</p>
          <button className="ks-btn" onClick={onExit}>Back to grammar</button>
        </div>
      </>
    );
  }

  const q = questions[idx];
  const submit = (correct) => { if (correct) setScore(s => s + 1); setSubmitted(true); };
  const next = () => { setSubmitted(false); setSelected(null); setTyped(''); setIdx(i => i + 1); };

  return (
    <>
      <PageHeader title="Fill in Blank" right={<button className="ks-btn-ghost" onClick={onExit}>← Exit</button>} />
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
        <span style={{ fontSize: 13, color: 'var(--text-3)', fontWeight: 600 }}>{idx + 1} / {questions.length}</span>
        <span style={{ fontSize: 13, color: 'var(--green)', fontWeight: 600 }}>{score} correct</span>
      </div>
      <div className="ks-progress" style={{ marginBottom: 16 }}>
        <div className="ks-progress-bar" style={{ width: `${(idx / questions.length) * 100}%` }} />
      </div>
      <div className="ks-test-q">
        <div style={{ fontSize: 13, color: 'var(--text-2)', marginBottom: 10 }}>Which grammar form completes this sentence?</div>
        <div className="ks-kr" style={{ fontSize: 20, fontWeight: 600, lineHeight: 1.7, marginBottom: 4 }}>{q.blanked}</div>
        <div style={{ fontSize: 13, color: 'var(--text-3)', marginBottom: submitted ? 14 : 18 }}>{q.example.english}</div>
        {submitted && (
          <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start', padding: '10px 14px', borderRadius: 8, background: 'var(--surface-2)', border: '1px solid var(--border)', marginBottom: 14 }}>
            <SpeakButton text={q.example.korean} />
            <div>
              <div style={{ fontSize: 11, color: 'var(--text-3)', marginBottom: 3 }}>
                Answer: <strong>{q.example.targetText}</strong> — {q.pattern.pattern} ({q.pattern.meaning})
              </div>
              <span className="ks-kr" style={{ fontSize: 14 }}>{q.example.korean}</span>
            </div>
          </div>
        )}
        {q.mode === 'mc' && (
          <div className="ks-test-options">
            {q.options.map((opt, i) => {
              const isCorrect = submitted && opt === q.example.targetText;
              const isWrong = submitted && selected === i && opt !== q.example.targetText;
              return (
                <button key={i}
                  className={`ks-test-option ${!submitted && selected === i ? 'selected' : ''} ${isCorrect ? 'correct' : ''} ${isWrong ? 'wrong' : ''}`}
                  onClick={() => { if (submitted) return; setSelected(i); submit(opt === q.example.targetText); }}>
                  <span style={{ fontWeight: 600 }}>{opt}</span>
                </button>
              );
            })}
          </div>
        )}
        {q.mode === 'type' && (
          <div>
            <input className="ks-input" value={typed} onChange={e => setTyped(e.target.value)}
              placeholder="type the grammar form…" disabled={submitted} autoFocus
              onKeyDown={e => { if (e.key === 'Enter' && !submitted && typed.trim()) submit(typed.trim() === q.example.targetText); }} />
            {submitted && (
              <div style={{ marginTop: 8, fontSize: 13, color: typed.trim() === q.example.targetText ? 'var(--green)' : 'var(--red)' }}>
                {typed.trim() === q.example.targetText ? '✓ Correct!' : `✗ Answer: ${q.example.targetText}`}
              </div>
            )}
            {!submitted && (
              <button className="ks-btn" style={{ marginTop: 10 }} disabled={!typed.trim()}
                onClick={() => submit(typed.trim() === q.example.targetText)}>Submit</button>
            )}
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
