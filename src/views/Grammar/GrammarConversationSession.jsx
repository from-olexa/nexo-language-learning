import React, { useState, useMemo } from 'react';
import PageHeader from '../../components/PageHeader';
import SpeakButton from '../../components/SpeakButton';
import { shuffle } from '../../lib/utils';

export default function GrammarConversationSession({ patterns, onExit }) {
  const questions = useMemo(() => {
    const pool = patterns.filter(p => (p.conversation || []).length >= 2);
    const allLastLines = pool.map(p => p.conversation[p.conversation.length - 1].text);
    return shuffle(pool).map(p => {
      const lines = p.conversation;
      const lastLine = lines[lines.length - 1];
      const distractors = shuffle(allLastLines.filter(t => t !== lastLine.text)).slice(0, 3);
      const options = shuffle([lastLine.text, ...distractors]);
      return { pattern: p, context: lines.slice(0, -1), lastLine, options };
    });
  }, [patterns]);

  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState(null);
  const [submitted, setSubmitted] = useState(false);
  const [score, setScore] = useState(0);

  if (questions.length === 0) {
    return (
      <>
        <PageHeader title="Complete the Conversation" right={<button className="ks-btn-ghost" onClick={onExit}>← Back</button>} />
        <div className="ks-card ks-empty" style={{ padding: '60px 20px' }}>
          <p style={{ marginBottom: 8 }}>No conversation examples yet.</p>
          <p style={{ fontSize: 13, color: 'var(--text-3)', margin: 0 }}>
            Add conversation examples to grammar patterns to unlock this mode.
          </p>
        </div>
      </>
    );
  }

  if (idx >= questions.length) {
    const pct = Math.round((score / questions.length) * 100);
    return (
      <>
        <PageHeader title="Complete the Conversation" right={<button className="ks-btn-ghost" onClick={onExit}>← Done</button>} />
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

  const choose = (opt) => {
    if (submitted) return;
    setSelected(opt);
    if (opt === q.lastLine.text) setScore(s => s + 1);
    setSubmitted(true);
  };

  const next = () => { setSelected(null); setSubmitted(false); setIdx(i => i + 1); };

  return (
    <>
      <PageHeader title="Complete the Conversation" right={<button className="ks-btn-ghost" onClick={onExit}>← Exit</button>} />
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
        <span style={{ fontSize: 13, color: 'var(--text-3)', fontWeight: 600 }}>{idx + 1} / {questions.length}</span>
        <span style={{ fontSize: 13, color: 'var(--green)', fontWeight: 600 }}>{score} correct</span>
      </div>
      <div className="ks-progress" style={{ marginBottom: 16 }}>
        <div className="ks-progress-bar" style={{ width: `${(idx / questions.length) * 100}%` }} />
      </div>

      <div className="ks-test-q">
        <div style={{ fontSize: 12, color: 'var(--text-3)', marginBottom: 14 }}>
          Pattern: <strong>{q.pattern.pattern}</strong> — {q.pattern.meaning}
        </div>

        <div style={{ marginBottom: 16, padding: '12px 16px', background: 'var(--surface-2)', borderRadius: 10 }}>
          {q.context.map((line, i) => (
            <div key={i} style={{ display: 'flex', gap: 10, marginBottom: 8, alignItems: 'flex-start' }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--accent)', minWidth: 20, paddingTop: 2 }}>{line.speaker}:</span>
              <span className="ks-kr" style={{ fontSize: 16, lineHeight: 1.5, flex: 1 }}>{line.text}</span>
              <SpeakButton text={line.text} size="sm" />
            </div>
          ))}
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-3)', minWidth: 20 }}>{q.lastLine.speaker}:</span>
            <span style={{ color: 'var(--text-3)', fontStyle: 'italic', fontSize: 15 }}>___</span>
          </div>
        </div>

        <div style={{ fontSize: 13, color: 'var(--text-2)', marginBottom: 12 }}>How does {q.lastLine.speaker} respond?</div>

        <div className="ks-test-options">
          {q.options.map((opt, i) => {
            const isCorrect = submitted && opt === q.lastLine.text;
            const isWrong = submitted && selected === opt && opt !== q.lastLine.text;
            return (
              <button key={i}
                className={`ks-test-option ${!submitted && selected === opt ? 'selected' : ''} ${isCorrect ? 'correct' : ''} ${isWrong ? 'wrong' : ''}`}
                onClick={() => choose(opt)}>
                <span className="ks-kr" style={{ fontSize: 15 }}>{opt}</span>
              </button>
            );
          })}
        </div>

        {submitted && (
          <div style={{ marginTop: 12, padding: '10px 14px', borderRadius: 8, background: 'var(--surface-2)', border: '1px solid var(--border)' }}>
            <div style={{ fontSize: 11, color: 'var(--text-3)', marginBottom: 4 }}>Full conversation:</div>
            {q.pattern.conversation.map((line, i) => (
              <div key={i} style={{ display: 'flex', gap: 8, marginBottom: 4, alignItems: 'flex-start' }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--accent)', minWidth: 20 }}>{line.speaker}:</span>
                <span className="ks-kr" style={{ fontSize: 14, lineHeight: 1.5 }}>{line.text}</span>
                <SpeakButton text={line.text} size="sm" />
              </div>
            ))}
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
