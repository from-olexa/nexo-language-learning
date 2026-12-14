import React, { useEffect, useMemo, useRef, useState } from 'react';
import { extraNewWords, reviewAheadQueue, reviewedTodayCards } from '../lib/srs';

const AHEAD_SIZE = 20;
const NEW_SIZES = [5, 10, 20];
const CHEVRON = (open) => (
  <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" style={{ marginLeft: 6, transform: open ? 'rotate(180deg)' : 'none' }}>
    <path d="M2.5 7.5 6 4l3.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

// Shown when the daily review is done: lets the learner keep going on purpose.
// Two buttons on one row, each opening a small menu: "Learn new words" asks how many,
// "Review" offers today's words again (free practice, no schedule change) or reviewing ahead.
// onStart(items, mode): mode 'srs' grades into the schedule, 'review' is free practice.
export default function StudyMore({ entries, onStart, align = 'center' }) {
  const fresh = useMemo(() => extraNewWords(entries, Math.max(...NEW_SIZES)), [entries]);
  const ahead = useMemo(() => reviewAheadQueue(entries, AHEAD_SIZE), [entries]);
  const todays = useMemo(() => reviewedTodayCards(entries), [entries]);
  const [open, setOpen] = useState(null); // 'new' | 'review' | null
  const rowRef = useRef(null);

  // Close the menu on a click outside it or on Escape
  useEffect(() => {
    if (!open) return;
    const onDown = (e) => { if (!rowRef.current?.contains(e.target)) setOpen(null); };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(null); };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('pointerdown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);

  if (!fresh.length && !ahead.length && !todays.length) {
    return <div style={{ fontSize: 13, color: 'var(--t-hero-muted, var(--text-3))' }}>You have studied everything for now. Add new words in Vocabulary.</div>;
  }

  // Sizes smaller than what is available, then everything that is left as the last choice
  const sizes = [...NEW_SIZES.filter(n => n < fresh.length), fresh.length];
  const toggle = (which) => setOpen(o => (o === which ? null : which));
  const start = (items, mode) => { setOpen(null); onStart(items, mode); };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: align === 'center' ? 'center' : 'flex-start', gap: 10 }}>
      <div style={{ fontSize: 13, color: 'var(--t-hero-muted, var(--text-2))' }}>Want to keep going?</div>
      <div className="ks-sm-row" ref={rowRef} style={{ display: 'flex', gap: 8, justifyContent: align === 'center' ? 'center' : 'flex-start' }}>
        {fresh.length > 0 && (
          <div className="ks-sm-wrap">
            <button className="ks-btn-ghost ks-sm-btn" aria-haspopup="true" aria-expanded={open === 'new'} onClick={() => toggle('new')}>
              Learn new words{CHEVRON(open === 'new')}
            </button>
            {open === 'new' && (
              <div className="ks-sm-menu" role="group" aria-label="How many new words">
                <div className="ks-sm-q">How many new words?</div>
                <div className="ks-sm-opts">
                  {sizes.map(n => (
                    <button key={n} onClick={() => start(fresh.slice(0, n), 'srs')}>
                      {n === fresh.length && n > NEW_SIZES[0] && !NEW_SIZES.includes(n) ? `All ${n}` : n}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
        {(todays.length > 0 || ahead.length > 0) && (
          <div className="ks-sm-wrap">
            <button className="ks-btn-ghost ks-sm-btn" aria-haspopup="true" aria-expanded={open === 'review'} onClick={() => toggle('review')}>
              Review{CHEVRON(open === 'review')}
            </button>
            {open === 'review' && (
              <div className="ks-sm-menu ks-sm-list" role="group" aria-label="What to review">
                <div className="ks-sm-q">What to review?</div>
                {todays.length > 0 && (
                  <button onClick={() => start(todays, 'review')}>
                    <b>Today’s words · {todays.length}</b><span>Go over them again. Your schedule stays as it is.</span>
                  </button>
                )}
                {ahead.length > 0 && (
                  <button onClick={() => start(ahead, 'srs')}>
                    <b>Review ahead · {ahead.length}</b><span>Cards due in the next days, soonest first.</span>
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
