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

  const modeTitle = { srs: 'SRS Flashcards', review: 'Free flashcards', match: 'Match', test: 'Test', type: 'Write' }[mode];
  const minNeeded = mode === 'match' ? 6 : mode === 'test' ? 4 : 1;
  const canStart = pool.length >= minNeeded;

  const start = () => {
    const items = mode === 'srs' ? pool : shuffle(pool).slice(0, count);
    onStart(items);
  };

  const chip = (active) => ({
    fontSize: 12, fontWeight: 500, padding: '5px 13px', borderRadius: 999,
    border: `1px solid ${active ? '#1a1a22' : 'var(--border-strong)'}`,
    cursor: 'pointer', fontFamily: 'inherit',
    background: active ? 'var(--accent)' : 'var(--surface)',
    color: active ? 'var(--text)' : 'var(--text-2)',
    transition: 'all 0.12s',
  });

  const sectionLabel = { fontSize: 11, fontWeight: 500, color: 'var(--text-3)', marginBottom: 10 };
  const section = { paddingBottom: 20, borderBottom: '1px solid var(--border)', marginBottom: 20 };

  return (
    <>
      <PageHeader title={modeTitle} subtitle="Configure your session" right={<button className="ks-btn-ghost" onClick={onBack}>← Back</button>} />

      <div style={{ maxWidth: 560 }}>

        {/* Include */}
        <div style={section}>
          <div style={sectionLabel}>Include</div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {[
              { label: 'Words', checked: incWords, count: entries.filter(e => e.type === 'word').length, set: setIncWords },
              { label: 'Phrases', checked: incPhrases, count: entries.filter(e => e.subtype === 'phrase').length, set: setIncPhrases },
              { label: 'Sentences', checked: incSentences, count: entries.filter(e => e.subtype === 'sentence').length, set: setIncSentences },
            ].map(({ label, checked, count: c, set }) => (
              <button key={label} style={chip(checked)} onClick={() => set(v => !v)}>
                {label} <span style={{ opacity: 0.45, fontWeight: 400, marginLeft: 2 }}>{c}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Status */}
        <div style={section}>
          <div style={sectionLabel}>
            Status{statusFilters.size > 0 && <span style={{ color: 'var(--text-2)', marginLeft: 6 }}>· {statusFilters.size} selected</span>}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {STATUS_OPTIONS.map(({ value, label }) => (
              <button key={value} style={chip(statusFilters.has(value))}
                onClick={() => setStatusFilters(s => toggle(s, value))}>
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Tags */}
        {allTags.length > 0 && (
          <div style={section}>
            <div style={sectionLabel}>
              Tags{tagFilters.size > 0 && <span style={{ color: 'var(--text-2)', marginLeft: 6 }}>· {tagFilters.size} selected</span>}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {allTags.map(t => (
                <button key={t} style={chip(tagFilters.has(t))}
                  onClick={() => setTagFilters(s => toggle(s, t))}>
                  {t}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Count */}
        {mode !== 'srs' && (
          <div style={section}>
            <div style={sectionLabel}>Count</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <input
                type="number" className="ks-input" min={1} max={pool.length || 9999}
                value={count}
                onChange={e => setCount(Math.max(1, parseInt(e.target.value) || 1))}
                style={{ width: 72 }}
              />
              <span style={{ fontSize: 12, color: 'var(--text-3)' }}>of {pool.length}</span>
              <div style={{ display: 'flex', gap: 4, marginLeft: 4 }}>
                {[10, 20, 50].map(n => (
                  <button key={n} style={chip(count === n)} onClick={() => setCount(n)}>{n}</button>
                ))}
                <button style={chip(count >= pool.length)} onClick={() => setCount(pool.length)}>All</button>
              </div>
            </div>
          </div>
        )}

        {/* Start */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <button className="ks-btn" onClick={start} disabled={!canStart}>Start session</button>
          <span style={{ fontSize: 13, color: 'var(--text-3)' }}>
            {pool.length} item{pool.length === 1 ? '' : 's'}
            {!canStart && pool.length > 0 && <span style={{ color: 'var(--red)', marginLeft: 4 }}>· need {minNeeded}+</span>}
          </span>
        </div>
      </div>
    </>
  );
}
