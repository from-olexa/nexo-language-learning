import React from 'react';
import { useDialogFocus } from '../../hooks/useDialogFocus';

// Top bar of every practice session: close button, progress and a counter.
// Up to 40 items the progress is drawn as segments (one per card), more than that as a bar.
export default function SessionTop({ title, onExit, done = 0, total = 0, right }) {
  const segments = total > 0 && total <= 40;
  return (
    <header className="ks-pr-top">
      <button className="ks-pr-close" onClick={onExit} aria-label="Close session" title="Close session">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12" /></svg>
      </button>
      <div className="ks-pr-progress" role="progressbar" aria-label={`${title} progress`} aria-valuemin={0} aria-valuemax={total || 1} aria-valuenow={done}>
        {segments
          ? Array.from({ length: total }, (_, i) => <i key={i} className={i < done ? 'done' : i === done ? 'cur' : ''} />)
          : total > 0 && <span className="ks-pr-bar"><span style={{ width: `${Math.round(done / total * 100)}%` }} /></span>}
      </div>
      <div className="ks-pr-count">
        {right}
        <span className="ks-pr-pill">{title}{total > 0 && done < total ? ` · ${done + 1} of ${total}` : ''}</span>
      </div>
    </header>
  );
}

// Full-screen frame of a session: a dialog over the app that holds keyboard focus while it is open.
export function SessionFrame({ label = 'Practice session', children }) {
  const ref = useDialogFocus({ focusContainer: true });
  return <div ref={ref} tabIndex={-1} className="ks-pr-session" role="dialog" aria-modal="true" aria-label={label}>{children}</div>;
}
