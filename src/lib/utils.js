export const uuid = () =>
  typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2) + Date.now().toString(36);

export const nowISO = () => new Date().toISOString();
// Calendar day (YYYY-MM-DD) in the learner's own time zone, for a Date or an ISO timestamp.
// Timestamps are stored in UTC; days are always counted locally, so "today" starts at local midnight.
export const dayKey = (d) => { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
export const todayKey = () => dayKey(new Date());
export const dateFormat = (iso) =>
  iso ? new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '—';

export function disambiguationHint(entry) {
  if (entry.part_of_speech) return entry.part_of_speech;
  if (entry.tags?.length) return entry.tags[0];
  if (entry.notes) return entry.notes.slice(0, 25).trim();
  return null;
}

export function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function computeStreak(entries, meta) {
  const dates = new Set();
  entries.forEach(e => {
    if (e.last_reviewed) dates.add(dayKey(e.last_reviewed));
    if (e.date_added) dates.add(dayKey(e.date_added));
  });
  (meta?.activity_dates || []).forEach(d => dates.add(d));
  if (!dates.size) return 0;
  let streak = 0;
  const cur = new Date();
  for (;;) {
    const key = dayKey(cur);
    if (dates.has(key)) { streak++; cur.setDate(cur.getDate() - 1); }
    else if (streak === 0 && key === todayKey()) { cur.setDate(cur.getDate() - 1); continue; }
    else break;
    if (streak > 3650) break;
  }
  return streak;
}
