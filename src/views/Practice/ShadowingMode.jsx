import React, { useState, useMemo, useEffect } from 'react';
import PageHeader from '../../components/PageHeader';
import { speak, isSpeechAvailable } from '../../lib/audio';
import { shuffle } from '../../lib/utils';

const SPEEDS = [
  { label: '🐌 0.7×', v: 0.7 },
  { label: '▶ 0.9×', v: 0.9 },
  { label: '⚡ 1.1×', v: 1.1 },
];

export default function ShadowingMode({ allEntries, onExit }) {
  // Prefer sentences → phrases → words for shadowing
  const queue = useMemo(() => {
    const sentences = allEntries.filter(e => e.subtype === 'sentence' && e.hangul);
    if (sentences.length >= 3) return shuffle(sentences);
    const phrases = allEntries.filter(e => e.subtype === 'phrase' && e.hangul);
    const combined = [...sentences, ...phrases];
    if (combined.length >= 2) return shuffle(combined);
    return shuffle(allEntries.filter(e => e.hangul));
  }, [allEntries]);

  const [idx, setIdx] = useState(0);
  const [speed, setSpeed] = useState(0.9);
  const [showMeaning, setShowMeaning] = useState(false);
  const [count, setCount] = useState(0);

  const current = queue[idx % queue.length];

  useEffect(() => {
    if (current) speak(current.hangul, speed);
    setShowMeaning(false);
  }, [idx]);

  if (!isSpeechAvailable()) {
    return (
      <>
        <PageHeader title="Shadowing" right={<button className="ks-btn-ghost" onClick={onExit}>← Back</button>} />
        <div className="ks-card ks-empty" style={{ padding: '60px 20px' }}>
          <p style={{ marginBottom: 8 }}>TTS not available.</p>
          <p style={{ fontSize: 13, color: 'var(--text-3)', margin: 0 }}>Korean text-to-speech requires Chrome with a Korean voice installed.</p>
        </div>
      </>
    );
  }

  if (queue.length === 0) {
    return (
      <>
        <PageHeader title="Shadowing" right={<button className="ks-btn-ghost" onClick={onExit}>← Back</button>} />
        <div className="ks-card ks-empty" style={{ padding: '60px 20px' }}>No entries to shadow yet.</div>
      </>
    );
  }

  const next = () => { setCount(c => c + 1); setIdx(i => i + 1); };
  const replay = () => speak(current.hangul, speed);
  const changeSpeed = (v) => { setSpeed(v); speak(current.hangul, v); };

  return (
    <>
      <PageHeader title="Shadowing" right={<button className="ks-btn-ghost" onClick={onExit}>← Exit</button>} />
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        <span style={{ fontSize: 13, color: 'var(--text-3)', fontWeight: 600 }}>
          {count} {count === 1 ? 'sentence' : 'sentences'} practiced
        </span>
        <div style={{ display: 'flex', gap: 6 }}>
          {SPEEDS.map(s => (
            <button key={s.v}
              className="ks-btn-ghost"
              style={{ fontSize: 11, padding: '4px 10px', ...(speed === s.v ? { borderColor: 'var(--accent)', color: 'var(--accent)' } : {}) }}
              onClick={() => changeSpeed(s.v)}>
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <div className="ks-flash" style={{ cursor: 'default', minHeight: 260 }}>
        <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-3)', marginBottom: 18 }}>
          Listen → repeat out loud → next
        </div>
        <div className="ks-kr" style={{ fontSize: current.subtype === 'sentence' ? 24 : 36, fontWeight: 600, lineHeight: 1.5, textAlign: 'center', maxWidth: 560 }}>
          {current.hangul}
        </div>
        {showMeaning && current.meaning && (
          <div style={{ marginTop: 16, fontSize: 15, color: 'var(--text-2)' }}>{current.meaning}</div>
        )}
        {!showMeaning && (
          <button className="ks-btn-ghost" style={{ marginTop: 18, fontSize: 12 }} onClick={() => setShowMeaning(true)}>
            Show meaning
          </button>
        )}
      </div>

      <div style={{ marginTop: 18, display: 'flex', gap: 12, justifyContent: 'center' }}>
        <button className="ks-btn-ghost" onClick={replay} style={{ fontSize: 18, padding: '12px 20px' }} title="Replay">
          🔊 Replay
        </button>
        <button className="ks-btn" onClick={next} style={{ padding: '12px 28px', fontSize: 15 }}>
          Next →
        </button>
      </div>
    </>
  );
}
