import { db } from '../db/database';
import { dayKey, todayKey } from './utils';

// How many different cards were reviewed on each day, kept in meta ('review_days', synced with the account).
// A card only stores the date of its latest review, so counting from the cards alone makes a past day shrink
// as soon as its cards are reviewed again. The log keeps each day's count once it has been reached.
export const REVIEW_LOG_KEY = 'review_days';
const KEEP_DAYS = 400;

export function parseReviewLog(value) {
  try { const log = JSON.parse(value || '{}'); return log && typeof log === 'object' ? log : {}; } catch { return {}; }
}

// Cards whose latest review fell on each day, counted from the cards themselves.
export function countByDay(entries) {
  const counts = {};
  for (const e of entries) if (e.last_reviewed) { const d = dayKey(e.last_reviewed); counts[d] = (counts[d] || 0) + 1; }
  return counts;
}

// The number to show for a day: the logged count, or the count from the cards if that is higher
// (days before the log existed, or reviews made on a device that had not synced the log yet).
export const reviewsOn = (log, counts, day) => Math.max(log[day] || 0, counts[day] || 0);

// Call when a card is graded, with the cards as they were before this answer.
export async function recordReview(entries, card) {
  const today = todayKey();
  await db.transaction('rw', db.meta, async () => {
    const log = parseReviewLog((await db.meta.get(REVIEW_LOG_KEY))?.value);
    // Freeze what the cards show now, before this review moves the card's date away from an earlier day.
    for (const [d, n] of Object.entries(countByDay(entries))) if (n > (log[d] || 0)) log[d] = n;
    // A card counts once a day, however often it comes back.
    if (!card.last_reviewed || dayKey(card.last_reviewed) !== today) log[today] = (log[today] || 0) + 1;
    const kept = Object.keys(log).sort().slice(-KEEP_DAYS);
    await db.meta.put({ key: REVIEW_LOG_KEY, value: JSON.stringify(Object.fromEntries(kept.map(d => [d, log[d]]))) });
  });
}
