import React, { useState, useRef, useEffect } from 'react';
import SessionTop from './SessionTop';
import KrInput from './KrInput';
import SpeakButton from '../../components/SpeakButton';
import { useLanguage } from '../../contexts/LanguageContext';

export default function TypeSession({ items, onExit }) {
  const { language } = useLanguage();
  const words = items.filter(e => e.hangul?.trim() && e.meaning?.trim());
  const [idx, setIdx] = useState(0);
  const [typed, setTyped] = useState('');
  const [revealed, setRevealed] = useState(false);
  const [correct, setCorrect] = useState(0);
  const [done, setDone] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => { if (!revealed) inputRef.current?.focus(); }, [idx, revealed]);

  if (!words.length) {
    return (
      <>
        <SessionTop title="Typing" onExit={onExit} />
        <div className="ks-card ks-empty" style={{ padding: '60px 20px' }}>No words to practice.</div>
      </>
    );
  }

  if (done) {
    const total = words.length;
    const pct = Math.round((correct / total) * 100);
    return (
      <>
        <SessionTop title="Results" onExit={onExit} />
        <div className="ks-card" style={{ padding: 40, textAlign: 'center' }}>
          <div className="ks-display" style={{ fontSize: 64, color: pct >= 70 ? 'var(--green)' : 'var(--amber)' }}>{pct}%</div>
          <div style={{ fontSize: 15, color: 'var(--text-2)', marginTop: 6 }}>{correct} / {total} correct</div>
          <button className="ks-btn" style={{ marginTop: 24 }} onClick={onExit}>Finish</button>
        </div>
      </>
    );
  }

  const word = words[idx];
  const isCorrect = typed.trim() === word.hangul.trim();

  const check = () => {
    if (!typed.trim()) return;
    if (isCorrect) setCorrect(c => c + 1);
    setRevealed(true);
  };

  const next = () => {
    if (idx + 1 >= words.length) { setDone(true); return; }
    setIdx(i => i + 1);
    setTyped('');
    setRevealed(false);
  };

  return (
    <>
      <SessionTop title="Typing" onExit={onExit} done={idx} total={words.length} />

      <div className="ks-card" style={{ padding: '28px 32px', textAlign: 'center', marginBottom: 14 }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 14 }}>
          Write in {language}
        </div>
        <div style={{ fontSize: 28, fontWeight: 700, color: 'var(--text-1)', marginBottom: 6 }}>{word.meaning}</div>
        {word.part_of_speech && (
          <div style={{ fontSize: 12, color: 'var(--text-3)' }}>{word.part_of_speech}</div>
        )}
      </div>

      <div className="ks-card" style={{ padding: 24 }}>
        <KrInput inputRef={inputRef} className="big" value={typed} onChange={setTyped} onEnter={check} disabled={revealed} />

        {!revealed ? (
          <button className="ks-btn" style={{ width: '100%', marginTop: 14 }} onClick={check} disabled={!typed.trim()}>
            Check
          </button>
        ) : (
          <div style={{ marginTop: 18, textAlign: 'center' }}>
            {isCorrect ? (
              <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--green)', marginBottom: 16 }}>✓ Correct!</div>
            ) : (
              <div style={{ marginBottom: 16 }}>
                <div style={{ fontSize: 13, color: 'var(--red)', marginBottom: 8 }}>✗ Not quite — the answer is:</div>
                <div style={{ display: 'flex', gap: 10, alignItems: 'center', justifyContent: 'center' }}>
                  <span className="ks-kr" style={{ fontSize: 26, fontWeight: 700 }}>{word.hangul}</span>
                  <SpeakButton text={word.hangul} />
                </div>
              </div>
            )}
            <button className="ks-btn" style={{ width: '100%' }} onClick={next}>
              {idx + 1 >= words.length ? 'See results →' : 'Next →'}
            </button>
          </div>
        )}
      </div>
    </>
  );
}
