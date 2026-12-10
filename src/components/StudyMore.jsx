import React, { useMemo } from 'react';
import { extraNewWords, reviewAheadQueue } from '../lib/srs';

const AHEAD_SIZE = 20;

// Shown when the daily review is done: lets the learner keep going on purpose
// with new words beyond the daily goal or by reviewing ahead of schedule.
export default function StudyMore({ entries, onStart, align = 'center' }) {
  const fresh = useMemo(() => extraNewWords(entries, 10), [entries]);
  const ahead = useMemo(() => reviewAheadQueue(entries, AHEAD_SIZE), [entries]);

  if (!fresh.length && !ahead.length) {
    return <div style={{ fontSize: 13, color: 'var(--text-3)' }}>You have studied everything for now. Add new words in Vocabulary.</div>;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: align === 'center' ? 'center' : 'flex-start', gap: 10 }}>
      <div style={{ fontSize: 13, color: 'var(--text-2)' }}>Want to keep going?</div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: align === 'center' ? 'center' : 'flex-start' }}>
        {fresh.length > 0 && (
          <button className="ks-btn-ghost" onClick={() => onStart(fresh.slice(0, 5))}>
            Learn {Math.min(5, fresh.length)} new {Math.min(5, fresh.length) === 1 ? 'word' : 'words'}
          </button>
        )}
        {fresh.length > 5 && (
          <button className="ks-btn-ghost" onClick={() => onStart(fresh)}>Learn {fresh.length} new words</button>
        )}
        {ahead.length > 0 && (
          <button className="ks-btn-ghost" onClick={() => onStart(ahead)}>Review ahead · {ahead.length}</button>
        )}
      </div>
    </div>
  );
}
