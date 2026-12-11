import React, { useEffect, useMemo, useRef, useState } from 'react';
import { extraNewWords, reviewAheadQueue } from '../lib/srs';

const AHEAD_SIZE = 20;
const NEW_SIZES = [5, 10, 20];

// Shown when the daily review is done: lets the learner keep going on purpose
// with new words beyond the daily goal or by reviewing ahead of schedule.
// "Learn new words" is one button; it opens a small menu that asks how many.
export default function StudyMore({ entries, onStart, align = 'center' }) {
  const fresh = useMemo(() => extraNewWords(entries, Math.max(...NEW_SIZES)), [entries]);
  const ahead = useMemo(() => reviewAheadQueue(entries, AHEAD_SIZE), [entries]);
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  // Close the menu on a click outside it or on Escape
  useEffect(() => {
    if (!open) return;
    const onDown = (e) => { if (!wrapRef.current?.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('pointerdown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);

  if (!fresh.length && !ahead.length) {
    return <div style={{ fontSize: 13, color: 'var(--t-hero-muted, var(--text-3))' }}>You have studied everything for now. Add new words in Vocabulary.</div>;
  }

  // Sizes smaller than what is available, then everything that is left as the last choice
  const sizes = [...NEW_SIZES.filter(n => n < fresh.length), fresh.length];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: align === 'center' ? 'center' : 'flex-start', gap: 10 }}>
      <div style={{ fontSize: 13, color: 'var(--t-hero-muted, var(--text-2))' }}>Want to keep going?</div>
      <div className="ks-sm-row" style={{ display: 'flex', gap: 8, justifyContent: align === 'center' ? 'center' : 'flex-start' }}>
        {fresh.length > 0 && (
          <div className="ks-sm-wrap" ref={wrapRef}>
            <button className="ks-btn-ghost ks-sm-btn" aria-haspopup="true" aria-expanded={open} onClick={() => setOpen(o => !o)}>
              Learn new words
              <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" style={{ marginLeft: 6, transform: open ? 'rotate(180deg)' : 'none' }}>
                <path d="M2.5 7.5 6 4l3.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            {open && (
              <div className="ks-sm-menu" role="group" aria-label="How many new words">
                <div className="ks-sm-q">How many new words?</div>
                <div className="ks-sm-opts">
                  {sizes.map(n => (
                    <button key={n} onClick={() => { setOpen(false); onStart(fresh.slice(0, n)); }}>
                      {n === fresh.length && n > NEW_SIZES[0] && !NEW_SIZES.includes(n) ? `All ${n}` : n}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
        {ahead.length > 0 && (
          <button className="ks-btn-ghost ks-sm-btn" onClick={() => onStart(ahead)}>Review ahead · {ahead.length}</button>
        )}
      </div>
    </div>
  );
}
