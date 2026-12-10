import React, { useState, useMemo } from 'react';
import { isDue } from '../../lib/srs';

const Svg = ({ children, size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
);
const MAX_RESULTS = 8;

// "Choose words": today's queue as a list the learner edits before starting — remove words,
// search the word list and add others. The session then runs as the daily review (SM-2 is applied).
export default function ChooseWords({ entries, initial, onStart, onBack }) {
  const [picked, setPicked] = useState(() => initial.map(e => e.id));
  const [query, setQuery] = useState('');
  const byId = useMemo(() => new Map(entries.map(e => [e.id, e])), [entries]);
  const items = picked.map(id => byId.get(id)).filter(Boolean);
  const pickedSet = new Set(picked);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return entries
      .filter(e => !pickedSet.has(e.id) && e.meaning?.trim() && (e.hangul?.toLowerCase().includes(q) || e.meaning.toLowerCase().includes(q)))
      .sort((a, b) => (a.hangul?.startsWith(query.trim()) ? -1 : 0) - (b.hangul?.startsWith(query.trim()) ? -1 : 0))
      .slice(0, MAX_RESULTS);
  }, [entries, query, picked]); // eslint-disable-line react-hooks/exhaustive-deps

  const label = (e) => (e.status === 'new' ? 'new' : isDue(e) ? 'due' : 'extra');
  const remove = (id) => setPicked(p => p.filter(x => x !== id));
  const add = (id) => setPicked(p => [...p, id]);

  return (
    <div className="ks-pr-choose">
      <header className="ks-td-head">
        <h1 className="ks-td-title">Choose words<span>Today’s queue. Remove words, or search and add others.</span></h1>
        <div className="ks-td-util">
          <button className="ks-btn-ghost" onClick={onBack}>Back</button>
          <button className="ks-btn" disabled={!items.length} onClick={() => onStart(items)}>Start session · {items.length}</button>
        </div>
      </header>

      <div className="ks-pr-choose-grid">
        <section className="ks-card ks-pr-choose-list" aria-labelledby="ks-pr-choose-h">
          <div className="ks-td-hd"><h3 id="ks-pr-choose-h">In this session</h3><span className="ks-td-lbl">{items.length} {items.length === 1 ? 'word' : 'words'}</span></div>
          {items.length ? (
            <ul>
              {items.map(e => (
                <li key={e.id} className="ks-pr-choose-row">
                  <span className="ks-kr ks-pr-choose-k">{e.hangul}</span>
                  <span className="ks-pr-choose-m">{e.meaning}</span>
                  <span className={`ks-td-tag${label(e) === 'new' ? ' new' : ''}`}>{label(e)}</span>
                  <button className="ks-pr-choose-x" onClick={() => remove(e.id)} aria-label={`Remove ${e.hangul}, ${e.meaning}`}><Svg><path d="M18 6 6 18M6 6l12 12" /></Svg></button>
                </li>
              ))}
            </ul>
          ) : <p className="ks-pr-choose-empty">No words yet. Search on the right to add some.</p>}
        </section>

        <section className="ks-card ks-pr-choose-add" aria-labelledby="ks-pr-add-h">
          <div className="ks-td-hd"><h3 id="ks-pr-add-h">Add words</h3></div>
          <input className="ks-input" type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search in Korean or English" aria-label="Search your words" />
          {query.trim() && (
            results.length ? (
              <ul>
                {results.map(e => (
                  <li key={e.id} className="ks-pr-choose-row">
                    <span className="ks-kr ks-pr-choose-k">{e.hangul}</span>
                    <span className="ks-pr-choose-m">{e.meaning}</span>
                    <button className="ks-pr-choose-plus" onClick={() => add(e.id)} aria-label={`Add ${e.hangul}, ${e.meaning}`}><Svg><path d="M12 5v14M5 12h14" /></Svg></button>
                  </li>
                ))}
              </ul>
            ) : <p className="ks-pr-choose-empty">Nothing found for “{query.trim()}”.</p>
          )}
        </section>
      </div>
    </div>
  );
}
