import React, { useState, useEffect, useRef, useMemo } from 'react';
import PageHeader from '../../components/PageHeader';
import SpeakButton from '../../components/SpeakButton';
import { applySM2 } from '../../lib/srs';
import { speak } from '../../lib/audio';
import { todayKey, disambiguationHint } from '../../lib/utils';
import { useMeta } from '../../hooks/useMeta';
import { FORMALITY_SHORT } from '../../constants';
import { useLanguage } from '../../contexts/LanguageContext';

export default function FlashcardsSession({ items, mode, onUpdate, onExit, allEntries = [] }) {
  const [idx, setIdx] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [direction, setDirection] = useState('kr_to_en');
  const [initialSize] = useState(items.length);
  const [queue, setQueue] = useState(items);

  const { autoplayAudio, setAutoplayAudio } = useMeta();
  const { language } = useLanguage();
  const autoplayRef = useRef(autoplayAudio);
  autoplayRef.current = autoplayAudio;

  const current = queue[idx];
  const gradeRef = useRef(null);

  const ambiguousHangul = useMemo(() => {
    const counts = new Map();
    allEntries.filter(e => e.type === 'word').forEach(e => counts.set(e.hangul, (counts.get(e.hangul) || 0) + 1));
    return new Set([...counts.entries()].filter(([, c]) => c > 1).map(([h]) => h));
  }, [allEntries]);

  useEffect(() => {
    if (autoplayRef.current && current) speak(current.hangul);
  }, [idx]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return;
      if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!revealed) setRevealed(true); }
      if (revealed) {
        if (e.key === '1') gradeRef.current(1);
        if (e.key === '2') gradeRef.current(3);
        if (e.key === '3') gradeRef.current(5);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [revealed]);

  if (idx >= queue.length) {
    return (
      <>
        <PageHeader title={mode === 'srs' ? 'SRS Flashcards' : 'Free flashcards'} right={<button className="ks-btn-ghost" onClick={onExit}>← Done</button>} />
        <div className="ks-card ks-empty" style={{ padding: '60px 20px' }}>
          <img src="/illus-highfive.png" alt="" aria-hidden="true" style={{ width: 240, height: 220, objectFit: 'contain', marginBottom: 16 }} />
          <p className="ks-display" style={{ fontSize: 22, margin: '0 0 4px' }}>Session complete</p>
          <p style={{ color: 'var(--text-3)', margin: '0 0 24px' }}>You reviewed {initialSize} {initialSize === 1 ? 'item' : 'items'}.</p>
          <button className="ks-btn" onClick={onExit}>Back to practice</button>
        </div>
      </>
    );
  }

  const exampleSentences = allEntries.filter(
    e => e.parent_id === current.id && e.subtype === 'sentence'
  );

  const subtypeLabel = current.type === 'child' ? current.subtype : 'word';

  const grade = (q) => {
    if (mode === 'srs') {
      const updated = applySM2(current, q);
      const wasNew = current.status === 'new';
      onUpdate(current.id, wasNew ? { ...updated, first_reviewed: todayKey() } : updated);
    }
    if (mode === 'review' && q < 3) {
      setQueue(qu => [...qu, current]);
    }
    setRevealed(false);
    setIdx(i => i + 1);
  };
  // The keyboard handler reads the latest grade() through this ref. It must be assigned after
  // grade is declared; assigning it earlier throws on every render and crashes the session.
  gradeRef.current = grade;

  const autoplayToggle = (
    <label className="ks-check" style={{ fontSize: 12, gap: 6, cursor: 'pointer' }}>
      <input type="checkbox" checked={autoplayAudio} onChange={e => setAutoplayAudio(e.target.checked)} />
      <span className="ks-check-box" />
      Auto-play
    </label>
  );

  return (
    <>
      <PageHeader
        title={mode === 'srs' ? 'SRS Flashcards' : 'Free flashcards'}
        right={<button className="ks-btn-ghost" onClick={onExit}>← Exit</button>}
      />

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, flexWrap: 'wrap', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontSize: 13, color: 'var(--text-3)', fontWeight: 600 }}>{idx + 1} / {queue.length}</span>
          <span className={`ks-type-pill ${subtypeLabel}`}>{subtypeLabel}</span>
        </div>
        <div style={{ display: 'flex', align: 'center', gap: 14 }}>
          {autoplayToggle}
          <select className="ks-select" style={{ width: 'auto', fontSize: 12, padding: '6px 28px 6px 12px' }} value={direction} onChange={e => setDirection(e.target.value)}>
            <option value="kr_to_en">{language} → English</option>
            <option value="en_to_kr">English → {language}</option>
          </select>
        </div>
      </div>

      <div className="ks-progress" style={{ marginBottom: 16 }}>
        <div className="ks-progress-bar" style={{ width: `${Math.round((idx / queue.length) * 100)}%` }} />
      </div>

      <div className="ks-flash" onClick={() => !revealed && setRevealed(true)}>
        {direction === 'kr_to_en' ? (
          <>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div className="ks-kr" style={{ fontSize: current.type === 'child' ? 32 : 56, fontWeight: 600, lineHeight: 1.3, letterSpacing: '-0.01em', maxWidth: 680 }}>{current.hangul}</div>
              <SpeakButton text={current.hangul} />
            </div>
            {ambiguousHangul.has(current.hangul) && disambiguationHint(current) && (
              <div style={{ fontSize: 13, color: 'var(--text-3)', marginTop: 8, fontStyle: 'italic' }}>
                · {disambiguationHint(current)}
              </div>
            )}
            {revealed && (
              <>
                <div style={{ height: 1, background: 'var(--border)', width: 60, margin: '24px 0 18px' }} />
                <div style={{ fontSize: 20, fontWeight: 500 }}>{current.meaning}</div>
                <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
                  {current.part_of_speech && <span style={{ fontSize: 11, color: 'var(--text-3)', fontStyle: 'italic' }}>{current.part_of_speech}</span>}
                  {current.formality && <span className="ks-formality">{FORMALITY_SHORT(current.formality)}</span>}
                </div>
                {current.notes && <div style={{ marginTop: 14, color: 'var(--text-3)', fontSize: 13, fontStyle: 'italic', maxWidth: 480, whiteSpace: 'pre-wrap' }}>{current.notes}</div>}
                {exampleSentences.length > 0 && (
                  <div style={{ marginTop: 22, width: '100%', maxWidth: 500, textAlign: 'left' }}>
                    <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-3)', marginBottom: 10 }}>Example sentences</div>
                    {exampleSentences.map(s => (
                      <div key={s.id} style={{ marginBottom: 12, display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                        <SpeakButton text={s.hangul} />
                        <div>
                          <div className="ks-kr" style={{ fontSize: 15, fontWeight: 500, color: 'var(--text)', lineHeight: 1.4 }}>{s.hangul}</div>
                          <div style={{ fontSize: 13, color: 'var(--text-2)', marginTop: 2 }}>{s.meaning}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </>
        ) : (
          <>
            <div className="ks-display" style={{ fontSize: 28, fontWeight: 500 }}>{current.meaning}</div>
            {current.part_of_speech && <div style={{ fontSize: 12, color: 'var(--text-3)', marginTop: 8, fontStyle: 'italic' }}>{current.part_of_speech}</div>}
            {revealed && (
              <>
                <div style={{ height: 1, background: 'var(--border)', width: 60, margin: '24px 0 18px' }} />
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div className="ks-kr" style={{ fontSize: current.type === 'child' ? 28 : 48, fontWeight: 600, color: 'var(--accent)', maxWidth: 680 }}>{current.hangul}</div>
                  <SpeakButton text={current.hangul} />
                </div>
                {current.formality && <div className="ks-formality" style={{ marginTop: 12 }}>{FORMALITY_SHORT(current.formality)}</div>}
                {current.notes && <div style={{ marginTop: 14, color: 'var(--text-3)', fontSize: 13, fontStyle: 'italic', maxWidth: 480, whiteSpace: 'pre-wrap' }}>{current.notes}</div>}
                {exampleSentences.length > 0 && (
                  <div style={{ marginTop: 22, width: '100%', maxWidth: 500, textAlign: 'left' }}>
                    <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-3)', marginBottom: 10 }}>Example sentences</div>
                    {exampleSentences.map(s => (
                      <div key={s.id} style={{ marginBottom: 12, display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                        <SpeakButton text={s.hangul} />
                        <div>
                          <div className="ks-kr" style={{ fontSize: 15, fontWeight: 500, color: 'var(--text)', lineHeight: 1.4 }}>{s.hangul}</div>
                          <div style={{ fontSize: 13, color: 'var(--text-2)', marginTop: 2 }}>{s.meaning}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </>
        )}
        {!revealed && <div className="hint">tap to reveal</div>}
      </div>

      {revealed ? (
        <div style={{ marginTop: 18, display: 'grid', gap: 10, gridTemplateColumns: 'repeat(3, 1fr)' }}>
          <button className="ks-grade-miss" onClick={() => grade(1)}>
            <span style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 5, justifyContent: 'center' }}>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              Missed
            </span>
            <span style={{ fontSize: 11, opacity: 0.65, marginTop: 2, fontWeight: 400 }}>{mode === 'srs' ? 'reset interval' : 'show again'}</span>
            <span style={{ fontSize: 10, opacity: 0.45, marginTop: 1 }}>key 1</span>
          </button>
          <button className="ks-grade-hard" onClick={() => grade(3)}>
            <span style={{ fontWeight: 600 }}>Hard</span>
            <span style={{ fontSize: 11, opacity: 0.65, marginTop: 2, fontWeight: 400 }}>{mode === 'srs' ? 'small interval' : 'next'}</span>
            <span style={{ fontSize: 10, opacity: 0.45, marginTop: 1 }}>key 2</span>
          </button>
          <button className="ks-grade-knew" onClick={() => grade(5)}>
            <span style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 5, justifyContent: 'center' }}>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>
              Knew it
            </span>
            <span style={{ fontSize: 11, opacity: 0.75, marginTop: 2, fontWeight: 400 }}>{mode === 'srs' ? 'full interval' : 'next'}</span>
            <span style={{ fontSize: 10, opacity: 0.55, marginTop: 1 }}>key 3</span>
          </button>
        </div>
      ) : (
        <div style={{ marginTop: 18, textAlign: 'center' }}>
          <button className="ks-btn" onClick={() => setRevealed(true)}>Reveal answer <span style={{ opacity: 0.5, fontSize: 11, fontWeight: 400 }}>space</span></button>
        </div>
      )}

      {mode === 'srs' && (
        <div style={{ marginTop: 28, fontSize: 11, color: 'var(--text-3)', textAlign: 'center', fontWeight: 500 }}>
          reps {current.srs_repetitions} · interval {current.srs_interval_days}d · ease {current.srs_ease_factor?.toFixed?.(2) ?? '2.50'}
        </div>
      )}
    </>
  );
}
