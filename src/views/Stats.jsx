import React, { useMemo } from 'react';
import PageHeader from '../components/PageHeader';
import { buildDueQueue } from '../lib/srs';
import { useMeta } from '../hooks/useMeta';

const STATUS_COLORS = {
  new:       'var(--blue)',
  learning:  'var(--amber)',
  reviewing: 'var(--pink)',
  mastered:  'var(--green)',
};


function buildHeatmap(activityDates) {
  const active = new Set(activityDates || []);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Monday of current week
  const dow = today.getDay(); // 0=Sun
  const mondayOffset = dow === 0 ? 6 : dow - 1;
  const startDate = new Date(today);
  startDate.setDate(startDate.getDate() - mondayOffset - 12 * 7);

  const slots = [];
  for (let w = 0; w < 13; w++) {
    for (let d = 0; d < 7; d++) {
      const date = new Date(startDate);
      date.setDate(date.getDate() + w * 7 + d);
      const key = date.toISOString().slice(0, 10);
      slots.push({ key, week: w, day: d, isActive: active.has(key), isFuture: date > today });
    }
  }
  return slots;
}

export default function Stats({ entries, meta }) {
  const { newPerDay } = useMeta();
  const heatmap = useMemo(() => buildHeatmap(meta?.activity_dates), [meta]);
  const activeCount = meta?.activity_dates?.length ?? 0;

  const forecast = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() + i);
      const dayEnd = d.getTime() + 86400000;
      const dayStart = d.getTime();
      // Today uses buildDueQueue so the bar matches what the session will actually contain.
      const count = i === 0
        ? buildDueQueue(entries, newPerDay).length
        : Math.min(
            entries.filter(e => {
              const t = new Date(e.srs_next_due).getTime();
              return t >= dayStart && t < dayEnd;
            }).length,
            newPerDay
          );
      const label = i === 0 ? 'Today' : d.toLocaleDateString('en-US', { weekday: 'short' });
      return { label, count, isToday: i === 0 };
    });
  }, [entries, newPerDay]);

  const forecastMax = Math.max(...forecast.map(f => f.count), 1);

  const progress = useMemo(() => {
    const counts = { new: 0, learning: 0, reviewing: 0, mastered: 0 };
    entries.forEach(e => { counts[e.status] = (counts[e.status] || 0) + 1; });
    const total = entries.length || 1;
    return Object.entries(counts).map(([status, count]) => ({
      status, count, pct: Math.round((count / total) * 100),
    }));
  }, [entries]);

  const pctMastered = Math.round(((entries.filter(e => e.status === 'mastered').length) / (entries.length || 1)) * 100);

  return (
    <>
      <PageHeader title="Stats" />

      {/* Activity heatmap + Upcoming reviews side by side */}
      <div className="ks-stats-top-grid">

        {/* Heatmap — dark card */}
        <div style={{ background: '#1a1a22', borderRadius: 16, padding: 22, display: 'flex', flexDirection: 'column' }}>
          <div style={{ marginBottom: 14 }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: 'rgba(255,255,255,0.85)' }}>Activity</div>
            <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.35)', marginTop: 2 }}>{activeCount} active days</div>
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(13, 14px)', gap: 3, width: 'fit-content', marginBottom: 4 }}>
              {Array.from({ length: 13 }, (_, w) => {
                const slot = heatmap.find(s => s.week === w && s.day === 0);
                if (!slot) return <div key={w} />;
                const month = new Date(slot.key + 'T12:00:00').toLocaleDateString('en-US', { month: 'short' });
                const prev = heatmap.find(s => s.week === w - 1 && s.day === 0);
                const prevMonth = prev ? new Date(prev.key + 'T12:00:00').toLocaleDateString('en-US', { month: 'short' }) : null;
                return (
                  <div key={w} style={{ fontSize: 9, color: 'rgba(255,255,255,0.3)', overflow: 'visible', whiteSpace: 'nowrap' }}>
                    {month !== prevMonth ? month : ''}
                  </div>
                );
              })}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(13, 14px)', gridTemplateRows: 'repeat(7, 14px)', gap: 3, width: 'fit-content' }}>
              {heatmap.map(({ key, week, day, isActive, isFuture }) => (
                <div key={key}
                  title={new Date(key + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
                  style={{ gridColumn: week + 1, gridRow: day + 1, width: 14, height: 14, borderRadius: 3, background: isActive ? 'var(--accent)' : 'rgba(255,255,255,0.08)', opacity: isFuture ? 0.2 : 1 }}
                />
              ))}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 6, marginTop: 10, alignItems: 'center', fontSize: 11, color: 'rgba(255,255,255,0.3)' }}>
            <span>less</span>
            {[0.2, 0.45, 0.7, 1].map(o => (
              <div key={o} style={{ width: 10, height: 10, borderRadius: 2, background: 'var(--accent)', opacity: o }} />
            ))}
            <span>more</span>
          </div>
        </div>

        {/* Upcoming reviews */}
        <div className="ks-card" style={{ padding: 22, display: 'flex', flexDirection: 'column' }}>
          <div style={{ marginBottom: 16 }}>
            <div style={{ fontSize: 13, fontWeight: 600 }}>Upcoming reviews</div>
            <div style={{ fontSize: 12, color: 'var(--text-3)', marginTop: 2 }}>next 7 days</div>
          </div>
          <div style={{ flex: 1, display: 'flex', gap: 6, alignItems: 'flex-end' }}>
            {forecast.map(({ label, count, isToday }) => (
              <div key={label} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                <div style={{ fontSize: 11, fontWeight: 600, color: isToday ? 'var(--accent-deep)' : 'var(--text-3)', minHeight: 16 }}>
                  {count > 0 ? count : ''}
                </div>
                <div style={{ width: '100%', height: count > 0 ? `${Math.max(4, Math.round((count / forecastMax) * 60))}px` : '4px', borderRadius: 3, background: isToday ? 'var(--accent)' : 'var(--border)' }} />
                <div style={{ fontSize: 10, color: isToday ? 'var(--accent-deep)' : 'var(--text-3)', fontWeight: isToday ? 700 : 400 }}>
                  {label}
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* Progress breakdown */}
      {entries.length > 0 && (
        <div className="ks-card" style={{ padding: 22, marginBottom: 16 }}>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 14 }}>
            <div style={{ fontSize: 13, fontWeight: 600 }}>Progress</div>
            <div style={{ fontSize: 12, color: 'var(--text-3)' }}>{pctMastered}% mastered · {entries.length} entries</div>
          </div>
          <div style={{ height: 8, background: 'var(--border)', borderRadius: 999, marginBottom: 20, overflow: 'hidden', display: 'flex', gap: 2 }}>
            {progress.filter(p => p.pct > 0).map(({ status, pct }) => (
              <div key={status} title={`${status}: ${pct}%`} style={{ width: `${pct}%`, background: STATUS_COLORS[status], transition: 'width 0.3s' }} />
            ))}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 4 }}>
            {progress.map(({ status, count, pct }) => (
              <div key={status}>
                <div style={{ fontSize: 28, fontWeight: 700, color: 'var(--text)', fontFamily: 'Bricolage Grotesque', letterSpacing: '-0.03em', lineHeight: 1 }}>{count}</div>
                <div style={{ fontSize: 10, color: STATUS_COLORS[status], marginTop: 6, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em' }}>{status}</div>
                <div style={{ fontSize: 10, color: 'var(--text-3)', marginTop: 2 }}>{pct}%</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
