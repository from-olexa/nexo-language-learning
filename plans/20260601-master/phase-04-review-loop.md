# Phase 04 — Review Loop & SRS Sustainability

status: done
updated: 2026-06-05

## Context Links
- Master plan: [plan.md](plan.md)
- SRS engine: `src/lib/srs.js`
- Scheduling consumers: `src/views/Today.jsx`, `src/views/Practice/*`
- Origin: brainstorm session 2026-06-05 (whole-project UX review)

## Overview
- **Priority:** High — closes the open feedback loop and makes daily load sustainable.
- **Status:** Done in code. Manual pass (last checklist item) still open.
- The practice engine is strong but *open-loop*: misses outside flashcards are ignored,
  weak words are buried, new cards flood the due pile, and "Start review" dumps the user
  on a picker instead of into a session. This phase fixes all four.

## Key Insights
- `miss_count` is already tracked by `applySM2` but only ever incremented in SRS flashcards.
  Test and Match never feed back, so the existing "⚠ Weak spots" filter under-counts.
- A new entry gets `srs_next_due = now`, so adding 50 words makes 50 items "due" instantly.
  There is **no daily new-card throttle** — the classic burnout cause for self-built SRS.
- The "weak" filter logic already exists in `SessionSetup` (`miss_count >= 3 && status !== 'mastered'`).
  Reuse that exact definition for a leech; do not invent a second one.
- Today's "Start review" calls `setView('practice')` → mode picker → setup. Three taps to study.

## Requirements
### Functional
1. **Daily new-card limit (user-settable).**
   - Setting `new_per_day` (default 15), editable in Tools.
   - When building the SRS-due pool, cap `status === 'new'` items to the remaining daily
     allowance; reviews (`srs_repetitions > 0`) are never capped.
   - Track introductions per day so the cap survives reloads and resets at local midnight.
2. **Split the due count.** Today shows reviews and new separately (e.g. "12 review · 8 new").
3. **One-tap Start review.** Today's button launches the due SRS session directly,
   skipping the mode picker and setup.
4. **Weak spots on Today.** A card listing top leeches (by `miss_count` desc) with a
   "Drill these" button that launches a focused session over exactly those items.
5. **Test & Match feed back.** A wrong answer in Test or Match bumps `miss_count` on the
   item (so it surfaces in weak spots). Test/Match do **not** alter SRS intervals.

### Non-functional
- No new dependencies. Pure logic + existing Dexie meta pattern.
- Degrade safely when there are zero leeches / zero new cards.

## Architecture
- **New-card accounting (KISS):** meta key `new_intro = { date: 'YYYY-MM-DD', count: N }`.
  Increment when a `new` card is first graded in SRS mode; if stored date != today, reset.
  Remaining allowance = `max(0, new_per_day - count)`.
- **Pool capping:** centralize in a small helper, e.g. `buildDueQueue(entries, allowance)`
  in `src/lib/srs.js` so Today's counts and the SRS session agree exactly.
- **Launch intent:** App holds `practiceLaunch` ( `{ mode, items? }` | null ). Today sets it
  and navigates to `practice`; `Practice` consumes it on mount — `{ mode:'srs' }` builds the
  capped due queue and jumps into `FlashcardsSession`; `{ mode:'review', items }` drills the
  provided weak list (review mode = no SRS writes, re-queues misses). A Back button returns
  to the normal mode picker.
- **Miss feedback:** pass an `onMiss(id)` callback (bumps `miss_count` via `onUpdate`) into
  `TestSession` and `MatchSession`.

## Related Code Files
**Modify**
- `src/lib/srs.js` — add `isLeech(e)`, `buildDueQueue(entries, allowance)`, `recordMiss(e)`
- `src/hooks/useMeta.js` — `new_per_day` getter/setter, `new_intro` counter + reset
- `src/views/Today.jsx` — split due count, weak-spots card, direct launch
- `src/App.jsx` — `practiceLaunch` state; pass to `Practice`
- `src/views/Practice/index.jsx` — consume launch intent; apply new-card cap to SRS pool
- `src/views/Practice/SessionSetup.jsx` — apply cap when mode === 'srs'
- `src/views/Practice/TestSession.jsx` — wire `onMiss`
- `src/views/Practice/MatchSession.jsx` — wire `onMiss`
- `src/views/Tools.jsx` — new-per-day setting UI
**Create**
- (none required — reuse existing components)

## Implementation Steps
1. `srs.js`: add `isLeech`, `recordMiss`, `buildDueQueue(entries, allowance)` (reviews first,
   then up to `allowance` new items, deterministic order).
2. `useMeta.js`: expose `newPerDay` (default 15), `setNewPerDay`, and `newIntroToday` +
   `bumpNewIntro()` with midnight reset using `todayKey()`.
3. `Tools.jsx`: number input for new-per-day (clamp 0–100).
4. `Today.jsx`: compute review vs new counts via `buildDueQueue`; render split stat;
   render weak-spots card (top 5 leeches) with "Drill these".
5. `App.jsx`: add `practiceLaunch` state + setter; pass both to `Today` and `Practice`.
6. `Practice/index.jsx`: on mount, if launch intent present, bypass picker; for SRS build the
   capped queue, for weak-drill use provided items in review mode.
7. `FlashcardsSession` (SRS mode): when grading a `new` card, call `bumpNewIntro()`.
8. `TestSession` + `MatchSession`: accept and call `onMiss(id)` on wrong answers.

## Todo List
- [x] `srs.js` helpers (`isLeech`, `recordMiss`, `buildDueQueue`)
- [x] `useMeta` new-card limit + daily intro counter
- [x] Tools setting UI
- [x] Today: split due count
- [x] Today: weak-spots card + drill launch
- [x] App: practiceLaunch wiring
- [x] Practice: consume launch intent + cap new cards
- [x] FlashcardsSession: bump intro counter on new-card grade
- [x] Test + Match: onMiss → miss_count
- [ ] Manual pass: add 50 words, confirm due pile is capped; miss in Test → appears in weak spots

## Success Criteria
- [ ] Adding 50 new words does not make all 50 due at once (respects `new_per_day`).
- [ ] Today shows review and new counts separately.
- [ ] "Start review" goes straight into a flashcard session.
- [ ] Weak-spots card lists chronically-missed items; "Drill these" sessions only those.
- [ ] A wrong answer in Test or Match makes the item appear in weak spots.
- [ ] No SRS interval changes from Test/Match.

## Risk Assessment
- **Daily counter timezone off-by-one** → use existing `todayKey()` (local date) everywhere.
- **Launch-intent state lost on refresh** → acceptable; intent is transient, refresh returns
  to the picker. Do not persist it.
- **New-card cap hides too much** → make the limit visible/editable and show "N new held back".

## Security Considerations
- None new. No network, no auth surface touched.

## Next Steps
- Depends on: nothing (self-contained).
- Unlocks: cleaner Stats forecast (new vs review separation can feed the 7-day forecast).
