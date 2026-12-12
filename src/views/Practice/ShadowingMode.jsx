import React, { useState, useMemo, useEffect } from 'react';
import SessionTop from './SessionTop';
import { speak, isSpeechAvailable } from '../../lib/audio';
import WritingShadow from './WritingShadow';
import SessionSetup from './SessionSetup';
import '../../styles/ds-shadow.css';

const SPEEDS = [
  { label: 'Slow 0.7×', v: 0.7 },
  { label: 'Normal 0.9×', v: 0.9 },
  { label: 'Fast 1.1×', v: 1.1 },
];

const MIC = <><path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3z" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></>;
const PEN = <><path d="M4 20h4L19 9l-4-4L4 16v4z" /><path d="m13.5 6.5 4 4" /></>;

// Shadowing asks first how to repeat: out loud (speaking) or in writing, a word copied again and again in a row.
// Then the same setup as the other modes picks the cards: what to include, status, type, tags and how many.
export default function ShadowingMode({ allEntries, onExit }) {
  const [kind, setKind] = useState(null);
  const [items, setItems] = useState(null);
  // Speaking works best on sentences and phrases; fall back to words when there are none.
  const hasLong = useMemo(() => allEntries.some(e => (e.subtype === 'sentence' || e.subtype === 'phrase') && e.hangul), [allEntries]);

  if (kind && items) {
    const choose = () => setItems(null);
    if (kind === 'speaking') return <SpeakingShadow items={items} onExit={onExit} onChoose={choose} />;
    return <WritingShadow words={items} onExit={onExit} onChoose={choose} />;
  }
  if (kind) {
    const defaults = kind === 'speaking'
      ? { words: !hasLong, phrases: true, sentences: true, count: 20, needsMeaning: false }
      : { words: true, phrases: false, sentences: false, count: 10, needsMeaning: false };
    return <SessionSetup key={kind} mode={`shadow-${kind}`} title={kind === 'speaking' ? 'Speaking shadowing' : 'Writing shadowing'}
      defaults={defaults} entries={allEntries} onStart={setItems} onBack={() => setKind(null)} />;
  }

  const icon = (paths) => <span className="ks-sh-opt-ic"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths}</svg></span>;
  return (
    <>
      <SessionTop title="Shadowing" onExit={onExit} />
      <div className="ks-sh-pick">
        <h2>How do you want to repeat?</h2>
        <button className="ks-sh-opt" onClick={() => setKind('speaking')} autoFocus>
          {icon(MIC)}<b>Speaking shadowing</b><span>Listen to a sentence and say it out loud after the voice.</span>
        </button>
        <button className="ks-sh-opt" onClick={() => setKind('writing')}>
          {icon(PEN)}<b>Writing shadowing</b><span>Write each word five times in a row, the last two from memory. A Korean keyboard is on screen.</span>
        </button>
      </div>
    </>
  );
}

function SpeakingShadow({ items, onExit, onChoose }) {
  const queue = items;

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
        <SessionTop title="Speaking shadowing" onExit={onExit} />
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
        <SessionTop title="Speaking shadowing" onExit={onExit} />
        <div className="ks-card ks-empty" style={{ padding: '60px 20px' }}>No entries to shadow yet.</div>
      </>
    );
  }

  const next = () => { setCount(c => c + 1); setIdx(i => i + 1); };
  const replay = () => speak(current.hangul, speed);
  const changeSpeed = (v) => { setSpeed(v); speak(current.hangul, v); };

  return (
    <>
      <SessionTop title="Speaking shadowing" onExit={onExit} right={<button className="ks-btn-ghost" onClick={onChoose}>Change words</button>} />
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        <span style={{ fontSize: 13, color: 'var(--text-3)', fontWeight: 600 }}>
          {count} {count === 1 ? 'sentence' : 'sentences'} practiced
        </span>
        <div style={{ display: 'flex', gap: 6 }}>
          {SPEEDS.map(s => (
            <button key={s.v}
              className="ks-btn-ghost"
              style={{ fontSize: 11, padding: '4px 10px', ...(speed === s.v ? { background: 'var(--t-primary)', borderColor: 'var(--t-primary)', color: 'var(--t-on-primary)' } : {}) }}
              aria-pressed={speed === s.v} onClick={() => changeSpeed(s.v)}>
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
          Replay
        </button>
        <button className="ks-btn" onClick={next} style={{ padding: '12px 28px', fontSize: 15 }}>
          Next →
        </button>
      </div>
    </>
  );
}
