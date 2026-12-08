import React, { useMemo } from 'react';
import PageHeader from '../components/PageHeader';
import Stat from '../components/Stat';
import SpeakButton from '../components/SpeakButton';
import { isDue, isLeech, buildDueQueue, countNewIntroToday } from '../lib/srs';
import { computeStreak } from '../lib/utils';
import { useMeta } from '../hooks/useMeta';

export default function Today({ entries, meta, setView, onLaunch }) {
  const { newPerDay } = useMeta();
  const stats = useMemo(() => {
    const byStatus = { new: 0, learning: 0, reviewing: 0, mastered: 0 };
    let weekAdded = 0;
    const weekAgo = Date.now() - 7 * 86400000;
    entries.forEach(e => {
      byStatus[e.status] = (byStatus[e.status] || 0) + 1;
      if (new Date(e.date_added).getTime() > weekAgo) weekAdded++;
    });
    return { byStatus, weekAdded };
  }, [entries]);

  const dueQueue = useMemo(() => buildDueQueue(entries, newPerDay), [entries, newPerDay]);
  const totalDueRaw = useMemo(() => entries.filter(isDue).length, [entries]);
  const reviewCount = dueQueue.filter(e => e.status !== 'new').length;
  const newInQueue = dueQueue.filter(e => e.status === 'new').length;
  const introduced = useMemo(() => countNewIntroToday(entries), [entries]);

  const leeches = useMemo(() =>
    entries.filter(isLeech).sort((a, b) => (b.miss_count || 0) - (a.miss_count || 0)).slice(0, 5),
    [entries]
  );

  const streak = useMemo(() => computeStreak(entries, meta), [entries, meta]);
  const dueList = useMemo(() => dueQueue.slice(0, 6), [dueQueue]);
  const todayStr = new Date().toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'long' });

  if (!entries.length) {
    return (
      <>
        <PageHeader title="Today" />
        <div className="ks-card ks-empty" style={{ padding: '60px 24px' }}>
          <svg width="180" height="154" viewBox="0 0 180 154" fill="none" aria-hidden="true" style={{ marginBottom: 24 }}>
            {/* Sparkle top-right large */}
            <path d="M152 14L154.5 5L157 14L166 16.5L157 19L154.5 28L152 19L143 16.5Z" fill="#1a1a22"/>
            {/* Sparkle left medium */}
            <path d="M18 56L20 48L22 56L30 58L22 60L20 68L18 60L10 58Z" fill="#1a1a22"/>
            {/* Sparkle bottom-right small */}
            <path d="M158 118L159.5 112L161 118L167 119.5L161 121L159.5 127L158 121L152 119.5Z" fill="#1a1a22"/>
            {/* Card back - rotated */}
            <rect x="45" y="43" width="90" height="68" rx="8" fill="white" stroke="#1a1a22" strokeWidth="2.5" transform="rotate(-13 90 77)"/>
            {/* Card middle - slight tilt */}
            <rect x="45" y="43" width="90" height="68" rx="8" fill="white" stroke="#1a1a22" strokeWidth="2.5" transform="rotate(-5 90 77)"/>
            {/* Card front */}
            <rect x="45" y="43" width="90" height="68" rx="8" fill="white" stroke="#1a1a22" strokeWidth="2.5"/>
            {/* Card content lines */}
            <line x1="62" y1="67" x2="118" y2="67" stroke="#1a1a22" strokeWidth="2" strokeLinecap="round"/>
            <line x1="62" y1="81" x2="100" y2="81" stroke="#1a1a22" strokeWidth="2" strokeLinecap="round"/>
            {/* Plus badge */}
            <circle cx="120" cy="103" r="12" fill="#1a1a22"/>
            <line x1="120" y1="97" x2="120" y2="109" stroke="white" strokeWidth="2.2" strokeLinecap="round"/>
            <line x1="114" y1="103" x2="126" y2="103" stroke="white" strokeWidth="2.2" strokeLinecap="round"/>
          </svg>
          <p className="ks-display" style={{ fontSize: 22, margin: '0 0 6px' }}>Start learning</p>
          <p style={{ color: 'var(--text-3)', margin: '0 0 24px' }}>Add your first word to get started.</p>
          <button className="ks-btn" onClick={() => setView('vocab')}>Go to Vocabulary</button>
        </div>
      </>
    );
  }

  return (
    <>
      <PageHeader title="Today" subtitle={todayStr} />

      <div className="ks-today-stats">
        <div style={{ flex: 1, display: 'flex', gap: 0 }}>
          {[
            { value: entries.length, label: 'entries' },
            { value: dueQueue.length, label: 'due today', accent: dueQueue.length > 0 },
            { value: introduced, label: 'new today' },
            { value: stats.weekAdded, label: 'this week' },
          ].map(({ value, label, accent }) => (
            <div key={label} style={{ flex: 1 }}>
              <div style={{ fontSize: 36, fontWeight: 800, color: accent ? 'var(--accent-deep)' : 'var(--text)', fontFamily: 'Bricolage Grotesque', letterSpacing: '-0.04em', lineHeight: 1 }}>{value}</div>
              <div style={{ fontSize: 10, color: 'var(--text-3)', marginTop: 5, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.07em' }}>{label}</div>
            </div>
          ))}
        </div>
        {streak > 0 && (
          <div className="ks-today-streak">
            <div style={{ fontSize: 36, fontWeight: 800, color: 'white', fontFamily: 'Bricolage Grotesque', letterSpacing: '-0.04em', lineHeight: 1 }}>{streak}</div>
            <div style={{ fontSize: 10, color: 'var(--accent)', marginTop: 5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em' }}>day streak</div>
          </div>
        )}
      </div>

      <div className="ks-card" style={{ marginBottom: 16, overflow: 'hidden' }}>
        <div style={{ padding: '18px 22px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
            <div style={{ fontSize: 15, fontWeight: 600 }}>Due for review</div>
            {dueQueue.length > 0 && (
              <div style={{ fontSize: 12, color: 'var(--text-3)' }}>
                {reviewCount > 0 && `${reviewCount} review${reviewCount !== 1 ? 's' : ''}`}
                {reviewCount > 0 && newInQueue > 0 && ' · '}
                {newInQueue > 0 && `${newInQueue} new`}
                {totalDueRaw > dueQueue.length && ` · ${totalDueRaw - dueQueue.length} held back by limit`}
              </div>
            )}
          </div>
          {dueQueue.length > 0 && (
            <button className="ks-btn" onClick={() => { onLaunch?.({ mode: 'srs', items: dueQueue }); setView('practice'); }}>
              Start review
            </button>
          )}
        </div>
        <div className="ks-divider" />
        {dueList.length === 0 ? (
          <div style={{ padding: '28px 22px', textAlign: 'center' }}>
            <img src="/illus-relaxed.png" alt="" aria-hidden="true" style={{ width: 180, height: 180, objectFit: 'contain', display: 'block', margin: '0 auto 10px' }} />
            <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text)', marginBottom: 4 }}>All caught up</div>
            <div style={{ fontSize: 13, color: 'var(--text-3)' }}>Nothing due right now.</div>
          </div>
        ) : dueList.map((e, i) => (
          <div key={e.id} className="ks-word-row">
            <span className="ks-num">{String(i + 1).padStart(2, '0')}</span>
            <span className={`ks-accent-bar ${e.status}`} />
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', minWidth: 0 }}>
              <span className={`ks-row-hangul ${e.type === 'child' ? 'child' : ''}`}>{e.hangul}</span>
              <SpeakButton text={e.hangul} />
              <span style={{ fontSize: 14, color: 'var(--text-2)', flex: 1, minWidth: 0 }}>{e.meaning}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
              <span className={`ks-type-pill ${e.type === 'child' ? e.subtype : 'word'}`}>{e.type === 'child' ? e.subtype : 'word'}</span>
              <span className={`ks-pill ks-pill-${e.status}`}>{e.status}</span>
            </div>
          </div>
        ))}
      </div>

      {leeches.length > 0 && (
        <div className="ks-card" style={{ marginBottom: 16, overflow: 'hidden' }}>
          <div style={{ padding: '18px 22px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
              <div style={{ fontSize: 15, fontWeight: 600 }}>Weak spots</div>
              <div style={{ fontSize: 12, color: 'var(--text-3)' }}>{leeches.length} {leeches.length === 1 ? 'item' : 'items'} missed 3+ times</div>
            </div>
            <button className="ks-btn-ghost" onClick={() => { onLaunch?.({ mode: 'review', items: leeches }); setView('practice'); }}>
              Drill these
            </button>
          </div>
          <div className="ks-divider" />
          {leeches.map((e, i) => (
            <div key={e.id} className="ks-word-row">
              <span className="ks-num">{String(i + 1).padStart(2, '0')}</span>
              <span className={`ks-accent-bar ${e.status}`} />
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', minWidth: 0 }}>
                <span className={`ks-row-hangul ${e.type === 'child' ? 'child' : ''}`}>{e.hangul}</span>
                <SpeakButton text={e.hangul} />
                <span style={{ fontSize: 14, color: 'var(--text-2)', flex: 1, minWidth: 0 }}>{e.meaning}</span>
              </div>
              <span style={{ fontSize: 11, color: 'var(--red)', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                {e.miss_count}
              </span>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
