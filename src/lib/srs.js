import { uuid, nowISO, todayKey, dayKey } from './utils';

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
  // "Hard to recall" (3) waits less than "Knew it" (5), so the two answers never schedule the same day:
  // first review 1 vs 2 days, second 3 vs 6, then ×1.2 vs ×ease.
  const hard = quality < 4;
  if (quality >= 3) {
    if (reps === 0) interval = hard ? 1 : 2;
    else if (reps === 1) interval = hard ? 3 : 6;
    else interval = Math.max(interval + 1, Math.round(interval * (hard ? 1.2 : ef)));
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
export const isDue = (e) => dayKey(e.srs_next_due) <= todayKey();

export const isLeech = (e) => (e.miss_count || 0) >= 3 && e.status !== 'mastered';

export function recordMiss(e) {
  return { ...e, miss_count: (e.miss_count || 0) + 1 };
}

// Phrases, sentences and conjugations join the review only after their word is known well
// (reviewing or mastered): first the word, then the examples with it. Examples that are
// already in progress keep their schedule, so nothing a learner started gets frozen.
const UNLOCKING_PARENT_STATUS = new Set(['reviewing', 'mastered']);

export function isChildUnlocked(child, parent) {
  if (child.status !== 'new') return true;
  return !!parent && UNLOCKING_PARENT_STATUS.has(parent.status);
}

// New cards come in a mixed order that changes every day, so words added long ago and words
// added yesterday have the same chance. The order is fixed within a day (a hash of the day and
// the card id), so the queue does not reshuffle while the app re-renders.
function dailyRank(id, day) {
  let h = 2166136261;
  const s = `${day}:${id}`;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

export function dailyMix(cards) {
  const day = todayKey();
  return cards.map(e => [dailyRank(e.id, day), e]).sort((a, b) => a[0] - b[0]).map(p => p[1]);
}

// Daily cap: once you've reviewed dailyLimit items today, queue is empty.
// Reviews go first (most overdue), new cards fill remaining slots up to the new-card budget.
export function buildDueQueue(entries, dailyLimit) {
  const today = todayKey();
  const reviewedToday = entries.filter(e => e.last_reviewed && dayKey(e.last_reviewed) === today).length;
  if (reviewedToday >= dailyLimit) return [];

  const words = new Map(entries.filter(e => e.type === 'word').map(e => [e.id, e]));
  const eligible = entries.filter(e => e.type !== 'child' || isChildUnlocked(e, words.get(e.parent_id)));

  const slotsLeft = dailyLimit - reviewedToday;
  const introduced = entries.filter(e => e.first_reviewed === today).length;
  const reviews = eligible.filter(e => isDue(e) && e.status !== 'new');
  const newCards = dailyMix(eligible.filter(e => isDue(e) && e.status === 'new'));

  const reviewsToShow = reviews.slice(0, slotsLeft);
  const newSlots = Math.min(
    Math.max(0, slotsLeft - reviewsToShow.length),
    Math.max(0, dailyLimit - introduced)
  );
  return [...reviewsToShow, ...newCards.slice(0, newSlots)];
}

// Extra study after the daily goal is done ("study more").
// New words that have never been studied, in the same daily mix as the queue (old and recent words together).
export function extraNewWords(entries, count) {
  return dailyMix(entries.filter(e => e.type === 'word' && e.status === 'new' && !e.first_reviewed))
    .slice(0, count);
}

// Items already in progress that are not due yet, soonest first: reviewing ahead of schedule.
export function reviewAheadQueue(entries, count) {
  return entries
    .filter(e => e.status !== 'new' && !isDue(e))
    .sort((a, b) => new Date(a.srs_next_due) - new Date(b.srs_next_due))
    .slice(0, count);
}

// Cards answered today (any session, any mode that grades).
export function reviewedTodayCards(entries) {
  const today = todayKey();
  return entries.filter(e => e.last_reviewed && dayKey(e.last_reviewed) === today);
}

// Today's set: what is still left in the daily queue, then what was already done today.
// It stays filled after the session, so the learner can look back at today's words.
export function todaysCards(entries, dailyLimit) {
  const left = buildDueQueue(entries, dailyLimit);
  const leftIds = new Set(left.map(e => e.id));
  const done = reviewedTodayCards(entries).filter(e => !leftIds.has(e.id));
  return { left, done, all: [...left, ...done] };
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
