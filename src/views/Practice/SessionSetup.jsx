import React, { useState, useMemo } from 'react';
import PageHeader from '../../components/PageHeader';
import { isDue, buildDueQueue } from '../../lib/srs';
import { shuffle } from '../../lib/utils';
import { useMeta } from '../../hooks/useMeta';

const STATUS_OPTIONS = [
  { value: 'new',       label: 'New' },
  { value: 'learning',  label: 'Learning' },
  { value: 'reviewing', label: 'Reviewing' },
  { value: 'mastered',  label: 'Mastered' },
  { value: 'weak',      label: 'Weak spots' },
];

function toggle(set, value) {
  const next = new Set(set);
  if (next.has(value)) next.delete(value); else next.add(value);
  return next;
}

export default function SessionSetup({ mode, entries, onStart, onBack }) {
  const { newPerDay } = useMeta();
  const [incWords, setIncWords] = useState(true);
  const [incPhrases, setIncPhrases] = useState(true);
  const [incSentences, setIncSentences] = useState(false);
  const [statusFilters, setStatusFilters] = useState(new Set());
  const [tagFilters, setTagFilters] = useState(new Set());
  const [count, setCount] = useState(20);

  const allTags = useMemo(() => {
    const set = new Set();
    entries.forEach(e => (e.tags || []).forEach(t => set.add(t)));
    return Array.from(set).sort();
  }, [entries]);

  const pool = useMemo(() => {
    const filtered = entries.filter(e => {
      if (e.type === 'word' && !incWords) return false;
      if (e.type === 'child' && e.subtype === 'phrase' && !incPhrases) return false;
      if (e.type === 'child' && e.subtype === 'sentence' && !incSentences) return false;
      if (mode === 'srs' && !isDue(e)) return false;
      if (statusFilters.size > 0) {
        const matches = [...statusFilters].some(s =>
          s === 'weak' ? ((e.miss_count || 0) >= 3 && e.status !== 'mastered') : e.status === s
        );
        if (!matches) return false;
      }
      if (tagFilters.size > 0 && !(e.tags || []).some(t => tagFilters.has(t))) return false;
      if (!e.meaning?.trim()) return false;
      return true;
    });
    if (mode !== 'srs') return filtered;
    return buildDueQueue(filtered, newPerDay);
  }, [entries, mode, incWords, incPhrases, incSentences, statusFilters, tagFilters, newPerDay]);

  const modeTitle = { srs: 'Daily review', review: 'Free practice', match: 'Match', test: 'Quiz', type: 'Typing' }[mode];
  const minNeeded = mode === 'match' ? 6 : mode === 'test' ? 4 : 1;
  const canStart = pool.length >= minNeeded;

  const start = () => {
    const items = mode === 'srs' ? pool : shuffle(pool).slice(0, count);
    onStart(items);
  };

  const chip = (active) => `ks-pr-chip${active ? ' on' : ''}`;

  return (
    <>
      <PageHeader title={modeTitle} subtitle="Choose what to practise" right={<button className="ks-btn-ghost" onClick={onBack}>← Back</button>} />

      <section className="ks-card ks-pr-setup">
        <div className="ks-pr-setup-sec">
          <div className="ks-td-lbl">Include</div>
          <div className="ks-pr-chips">
            {[
              { label: 'Words', checked: incWords, count: entries.filter(e => e.type === 'word').length, set: setIncWords },
              { label: 'Phrases', checked: incPhrases, count: entries.filter(e => e.subtype === 'phrase').length, set: setIncPhrases },
              { label: 'Sentences', checked: incSentences, count: entries.filter(e => e.subtype === 'sentence').length, set: setIncSentences },
            ].map(({ label, checked, count: c, set }) => (
              <button key={label} className={chip(checked)} aria-pressed={checked} onClick={() => set(v => !v)}>{label} <span>{c}</span></button>
            ))}
          </div>
        </div>

        <div className="ks-pr-setup-sec">
          <div className="ks-td-lbl">Status{statusFilters.size > 0 && ` · ${statusFilters.size} selected`}</div>
          <div className="ks-pr-chips">
            {STATUS_OPTIONS.map(({ value, label }) => (
              <button key={value} className={chip(statusFilters.has(value))} aria-pressed={statusFilters.has(value)} onClick={() => setStatusFilters(s => toggle(s, value))}>{label}</button>
            ))}
          </div>
        </div>

        {allTags.length > 0 && (
          <div className="ks-pr-setup-sec">
            <div className="ks-td-lbl">Tags{tagFilters.size > 0 && ` · ${tagFilters.size} selected`}</div>
            <div className="ks-pr-chips">
              {allTags.map(t => (
                <button key={t} className={chip(tagFilters.has(t))} aria-pressed={tagFilters.has(t)} onClick={() => setTagFilters(s => toggle(s, t))}>{t}</button>
              ))}
            </div>
          </div>
        )}

        {mode !== 'srs' && (
          <div className="ks-pr-setup-sec">
            <div className="ks-td-lbl">How many</div>
            <div className="ks-pr-chips">
              <input type="number" className="ks-input" min={1} max={pool.length || 9999} value={count}
                onChange={e => setCount(Math.max(1, parseInt(e.target.value) || 1))} style={{ width: 84 }} aria-label="Number of cards" />
              <span className="ks-td-lbl">of {pool.length}</span>
              {[10, 20, 50].map(n => <button key={n} className={chip(count === n)} onClick={() => setCount(n)}>{n}</button>)}
              <button className={chip(count >= pool.length)} onClick={() => setCount(pool.length)}>All</button>
            </div>
          </div>
        )}

        <div className="ks-pr-setup-foot">
          <button className="ks-btn" onClick={start} disabled={!canStart}>Start session</button>
          <span>
            {pool.length} {pool.length === 1 ? 'card' : 'cards'}
            {!canStart && pool.length > 0 && ` · this mode needs at least ${minNeeded}`}
          </span>
        </div>
      </section>
    </>
  );
}
