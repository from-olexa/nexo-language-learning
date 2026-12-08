export const uuid = () =>
  typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2) + Date.now().toString(36);

export const nowISO = () => new Date().toISOString();
export const todayKey = () => new Date().toISOString().slice(0, 10);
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
    if (e.last_reviewed) dates.add(e.last_reviewed.slice(0, 10));
    if (e.date_added) dates.add(e.date_added.slice(0, 10));
  });
  (meta?.activity_dates || []).forEach(d => dates.add(d));
  if (!dates.size) return 0;
  let streak = 0;
  const cur = new Date();
  for (;;) {
    const key = cur.toISOString().slice(0, 10);
    if (dates.has(key)) { streak++; cur.setDate(cur.getDate() - 1); }
    else if (streak === 0 && key === todayKey()) { cur.setDate(cur.getDate() - 1); continue; }
    else break;
    if (streak > 3650) break;
  }
  return streak;
}
