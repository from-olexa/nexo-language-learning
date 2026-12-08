import { uuid, nowISO, todayKey } from './utils';

export function createEntry(partial = {}) {
  return {
    id: uuid(),
    type: 'word',
    subtype: null,
    parent_id: null,
    hangul: '',
    meaning: '',
    part_of_speech: '',
    formality: '',
    notes: '',
    date_added: nowISO(),
    last_reviewed: null,
    first_reviewed: null,
    status: 'new',
    srs_interval_days: 0,
    srs_ease_factor: 2.5,
    srs_repetitions: 0,
    srs_next_due: nowISO(),
    miss_count: 0,
    tags: [],
    ...partial,
  };
}

// Returns SRS field overrides matching a manually chosen status.
// Use when the user picks a status at add/edit time instead of letting SM-2 drive it.
export function srsDefaultsForStatus(status) {
  const days = { new: 0, learning: 3, reviewing: 14, mastered: 30 }[status] ?? 0;
  const nextDue = new Date();
  nextDue.setDate(nextDue.getDate() + days);
  return {
    status,
    srs_repetitions: { new: 0, learning: 1, reviewing: 3, mastered: 5 }[status] ?? 0,
    srs_interval_days: { new: 1, learning: 3, reviewing: 14, mastered: 30 }[status] ?? 1,
    srs_ease_factor: 2.5,
    srs_next_due: nextDue.toISOString(),
  };
}

export function applySM2(item, quality) {
  let ef = item.srs_ease_factor ?? 2.5;
  let interval = item.srs_interval_days ?? 0;
  let reps = item.srs_repetitions ?? 0;
  if (quality >= 3) {
    if (reps === 0) interval = 1;
    else if (reps === 1) interval = 6;
    else interval = Math.max(1, Math.round(interval * ef));
    reps += 1;
  } else { reps = 0; interval = 1; }
  ef = Math.max(1.3, ef + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02)));
  const nextDue = new Date();
  nextDue.setDate(nextDue.getDate() + interval);
  let status = item.status;
  if (reps >= 5 && interval >= 21) status = 'mastered';
  else if (reps >= 3) status = 'reviewing';
  else if (reps >= 1) status = 'learning';
  return {
    ...item,
    srs_ease_factor: Number(ef.toFixed(3)),
    srs_interval_days: interval,
    srs_repetitions: reps,
    srs_next_due: nextDue.toISOString(),
    last_reviewed: nowISO(),
    status,
    miss_count: quality < 3 ? (item.miss_count || 0) + 1 : (item.miss_count || 0),
  };
}

// Compare dates only — a card due at 18:00 is available from the start of that day.
export const isDue = (e) => e.srs_next_due.slice(0, 10) <= todayKey();

export const isLeech = (e) => (e.miss_count || 0) >= 3 && e.status !== 'mastered';

export function recordMiss(e) {
  return { ...e, miss_count: (e.miss_count || 0) + 1 };
}

// Daily cap: once you've reviewed dailyLimit items today, queue is empty.
// Reviews go first (most overdue), new cards fill remaining slots up to the new-card budget.
export function buildDueQueue(entries, dailyLimit) {
  const today = todayKey();
  const reviewedToday = entries.filter(e => e.last_reviewed && e.last_reviewed.slice(0, 10) === today).length;
  if (reviewedToday >= dailyLimit) return [];

  const slotsLeft = dailyLimit - reviewedToday;
  const introduced = entries.filter(e => e.first_reviewed === today).length;
  const reviews = entries.filter(e => isDue(e) && e.status !== 'new');
  const newCards = entries.filter(e => isDue(e) && e.status === 'new');

  const reviewsToShow = reviews.slice(0, slotsLeft);
  const newSlots = Math.min(
    Math.max(0, slotsLeft - reviewsToShow.length),
    Math.max(0, dailyLimit - introduced)
  );
  return [...reviewsToShow, ...newCards.slice(0, newSlots)];
}

export function countNewIntroToday(entries) {
  const today = todayKey();
  return entries.filter(e => e.first_reviewed === today).length;
}

export function createGrammarPattern(partial = {}) {
  return {
    id: uuid(),
    pattern: '',
    meaning: '',
    type: 'connective',
    level: 'beginner',
    notes: '',
    side_notes: '',
    conversation: [],
    image_url: '',
    tags: [],
    examples: [],
    date_added: nowISO(),
    ...partial,
  };
}
