import React, { useState, useMemo } from 'react';
import PageHeader from '../../components/PageHeader';
import SpeakButton from '../../components/SpeakButton';
import { shuffle } from '../../lib/utils';
import { useLanguage } from '../../contexts/LanguageContext';

function buildQuestions(allEntries) {
  const wordMap = new Map(allEntries.filter(e => e.type === 'word').map(e => [e.id, e]));
  const wordPool = allEntries.filter(e => e.type === 'word' && e.hangul);
  const sentences = shuffle(allEntries.filter(e => e.subtype === 'sentence' && e.parent_id && e.hangul));

  return sentences.map(sent => {
    const parent = wordMap.get(sent.parent_id);
    if (!parent?.hangul) return null;
    const hasMatch = sent.hangul.includes(parent.hangul);
    const blanked = hasMatch ? sent.hangul.replace(parent.hangul, '___') : null;
    const distractors = shuffle(wordPool.filter(w => w.id !== parent.id)).slice(0, 3);
    const mode = distractors.length >= 3 ? 'mc' : 'type';
    const options = mode === 'mc'
      ? shuffle([parent, ...distractors]).map(w => ({ hangul: w.hangul, meaning: w.meaning, correct: w.id === parent.id }))
      : null;
    return { sent, parent, blanked, mode, options };
  }).filter(Boolean);
}

export default function FillInSentence({ allEntries, onExit }) {
  const { language } = useLanguage();
  const questions = useMemo(() => buildQuestions(allEntries), [allEntries]);
  const [idx, setIdx] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const [selected, setSelected] = useState(null);
  const [typed, setTyped] = useState('');
  const [score, setScore] = useState(0);

  if (questions.length === 0) {
    return (
      <>
        <PageHeader title="Fill in the Blank" right={<button className="ks-btn-ghost" onClick={onExit}>← Back</button>} />
        <div className="ks-card ks-empty" style={{ padding: '60px 20px' }}>
          <p style={{ marginBottom: 8 }}>Not enough data yet.</p>
          <p style={{ fontSize: 13, color: 'var(--text-3)', margin: 0 }}>Add example sentences to your vocabulary words first.</p>
        </div>
      </>
    );
  }

  if (idx >= questions.length) {
    const pct = Math.round((score / questions.length) * 100);
    return (
      <>
        <PageHeader title="Fill in the Blank" right={<button className="ks-btn-ghost" onClick={onExit}>← Done</button>} />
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
  const displayText = q.blanked ?? q.sent.hangul;

  const submit = (correct) => {
    if (correct) setScore(s => s + 1);
    setSubmitted(true);
  };

  const next = () => { setSubmitted(false); setSelected(null); setTyped(''); setIdx(i => i + 1); };

  return (
    <>
      <PageHeader title="Fill in the Blank" right={<button className="ks-btn-ghost" onClick={onExit}>← Exit</button>} />
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
        <span style={{ fontSize: 13, color: 'var(--text-3)', fontWeight: 600 }}>{idx + 1} / {questions.length}</span>
        <span style={{ fontSize: 13, color: 'var(--green)', fontWeight: 600 }}>{score} correct</span>
      </div>
      <div className="ks-progress" style={{ marginBottom: 16 }}>
        <div className="ks-progress-bar" style={{ width: `${(idx / questions.length) * 100}%` }} />
      </div>

      <div className="ks-test-q">
        <div style={{ fontSize: 13, color: 'var(--text-2)', marginBottom: 10 }}>
          {q.blanked ? 'Fill in the missing word:' : 'Which word belongs with this sentence?'}
        </div>
        <div className="ks-kr" style={{ fontSize: 19, fontWeight: 600, lineHeight: 1.6, marginBottom: 6 }}>{displayText}</div>
        <div style={{ fontSize: 13, color: 'var(--text-3)', marginBottom: submitted ? 14 : 0 }}>{q.sent.meaning}</div>

        {submitted && (
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '10px 14px', borderRadius: 8, background: 'var(--surface-2)', border: '1px solid var(--border)' }}>
            <SpeakButton text={q.sent.hangul} />
            <div>
              <div style={{ fontSize: 11, color: 'var(--text-3)', marginBottom: 2 }}>Answer</div>
              <span className="ks-kr" style={{ fontSize: 16, fontWeight: 600 }}>{q.parent.hangul}</span>
              <span style={{ fontSize: 13, color: 'var(--text-2)', marginLeft: 8 }}>{q.parent.meaning}</span>
            </div>
          </div>
        )}

        {q.mode === 'mc' && !submitted && (
          <div className="ks-test-options" style={{ marginTop: 14 }}>
            {q.options.map((opt, i) => (
              <button key={i} className="ks-test-option" onClick={() => { setSelected(i); submit(opt.correct); }}>
                <span className="ks-kr" style={{ fontWeight: 600 }}>{opt.hangul}</span>
                <span style={{ fontSize: 12, color: 'var(--text-3)', marginLeft: 8 }}>{opt.meaning}</span>
              </button>
            ))}
          </div>
        )}
        {q.mode === 'mc' && submitted && (
          <div className="ks-test-options" style={{ marginTop: 14 }}>
            {q.options.map((opt, i) => (
              <button key={i} className={`ks-test-option ${opt.correct ? 'correct' : (selected === i ? 'wrong' : '')}`}>
                <span className="ks-kr" style={{ fontWeight: 600 }}>{opt.hangul}</span>
              </button>
            ))}
          </div>
        )}

        {q.mode === 'type' && (
          <div style={{ marginTop: 14 }}>
            <input className="ks-input ks-kr-input" value={typed} onChange={e => setTyped(e.target.value)}
              placeholder={`type the ${language} word…`} disabled={submitted} lang="ko" autoFocus
              onKeyDown={e => { if (e.key === 'Enter' && !submitted && typed.trim()) submit(typed.trim() === q.parent.hangul); }}
            />
            {submitted && <div style={{ marginTop: 8, fontSize: 13, color: typed.trim() === q.parent.hangul ? 'var(--green)' : 'var(--red)' }}>
              {typed.trim() === q.parent.hangul ? '✓ Correct!' : `✗ Answer: ${q.parent.hangul}`}
            </div>}
            {!submitted && <button className="ks-btn" style={{ marginTop: 10 }} disabled={!typed.trim()}
              onClick={() => submit(typed.trim() === q.parent.hangul)}>Submit</button>}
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
