# Korean Learning System — Changelog

All notable changes to this project are recorded here. Most recent first.
Format: date · type · summary. Types: `feat`, `fix`, `refactor`, `docs`, `chore`.

---

## 2026-06-08 · fix — Daily session limit redesign

- **Total session cap** — `new_per_day` meta key now controls the entire session size (not just new cards). Reviews go first; new cards fill remaining slots. Raising the limit immediately reflects in Today and Stats.
- **`first_reviewed` field** — stamped on entries when a `new`-status card is graded for the first time in SRS mode. `countNewIntroToday(entries)` derives today's new-card count from this field — no separate counter, no stale closures, no race conditions. Cross-session new-card budget is respected.
- **`isDue` fix** — changed from timestamp comparison to date-only (`srs_next_due.slice(0,10) <= todayKey()`). Cards scheduled for later today are now available from the start of the day, consistent with the Stats forecast.
- **Today breakdown** — shows `N reviews · M new · X held back by limit` so the user knows what's deferred.

Files changed: `src/lib/srs.js`, `src/hooks/useMeta.js`, `src/views/Today.jsx`, `src/views/Stats.jsx`, `src/views/Practice/SessionSetup.jsx`, `src/views/Practice/FlashcardsSession.jsx`, `src/views/Tools.jsx`.

---

## 2026-06-05 · feat — Phase 04: Review Loop & SRS Sustainability

- **Daily new-card limit** — `new_per_day` meta key (default 15, editable in Tools → Practice). New cards are capped per day; reviews never capped.
- **Daily counter** — `new_intro = { date, count }` meta key; auto-resets at local midnight via `todayKey()`. Incremented in `FlashcardsSession` when a `new`-status card is graded.
- **Split due count** — Today shows "N review · M new" breakdown. `buildDueQueue(entries, allowance)` in `src/lib/srs.js` is the single source of truth used by both Today (display) and the SRS session (queue).
- **One-tap Start review** — Today's button passes `{ mode: 'srs', items: dueQueue }` as launch intent to App; Practice consumes it on mount and goes straight into FlashcardsSession, bypassing mode picker and SessionSetup.
- **Weak spots card on Today** — top 5 leeches (`miss_count >= 3`, not mastered) shown on Today with a "Drill these" button that launches a focused review session over exactly those items.
- **Test & Match feed back** — wrong answers in TestSession and MatchSession call `onMiss(id)` → increments `miss_count` on the entry (no SRS interval changes).

Files changed: `src/lib/srs.js`, `src/hooks/useMeta.js`, `src/views/Today.jsx`, `src/App.jsx`, `src/views/Practice/index.jsx`, `src/views/Practice/FlashcardsSession.jsx`, `src/views/Practice/TestSession.jsx`, `src/views/Practice/MatchSession.jsx`, `src/views/Tools.jsx`.

---

## 2026-06-05 · docs — Documentation & plan sync

**Why:** Docs had drifted badly — the roadmap still described the (long-shipped) single-file →
Vite migration as pending and linked to a deleted plan directory; `codebase-summary.md` and
`system-architecture.md` framed `window.storage` / single-file as "current."

- `docs/project-roadmap.md` — rewritten as a living roadmap reflecting shipped surface + active phases.
- `docs/codebase-summary.md` — flipped current/target; documents the live `src/` tree and Dexie v5 schema.
- `docs/system-architecture.md` — relabeled: Vite + React + Dexie is current; single-file is historical.
- `docs/INDEX.md` — fixed dead links to the retired `260531-1200-…` plan dir; pointed to `20260601-master`.
- `docs/project-overview-pdr.md`, `README.md` — corrected "current state" framing.
- `docs/project-changelog.md` — **created** (was required by rules but missing).
- `plans/20260601-master/plan.md` — Phase 02 (AI) marked done; added Phase 04 + 05; promoted
  "weak spots" out of backlog into Phase 04.
- **Added plans:** `phase-04-review-loop.md` (Review Loop & SRS Sustainability),
  `phase-05-ai-capture.md` (AI-Assisted Capture). _Pending implementation._

## 2026-06-01 (and earlier) · feat — Pre-sync shipped baseline

Recorded retroactively during the 2026-06-05 sync (these shipped before this changelog existed):

- **Foundation:** migrated single-file `korean_system.jsx` → Vite + React 18 + Dexie (IndexedDB).
- **Audio:** Web Speech API TTS (`SpeakButton`) across cards/rows; autoplay toggle.
- **Practice modes:** SRS flashcards, free flashcards, Match, Test, Write/Type, Pronunciation
  drill, Shadowing.
- **Grammar module:** notebook-style browser, fill-in-blank and conversation drills (grammar SRS removed).
- **Songs:** YouTube embed, lyric editor with per-line notes, add-to-vocab, TOPIK level tag.
- **Writing log:** entries with AI-assisted correction.
- **Tracker:** curriculum checklist import.
- **Stats:** activity heatmap, 7-day SRS forecast, progress snapshot.
- **AI features:** pluggable provider (Gemini / Groq / Anthropic) — example generation,
  grammar explanation, writing correction; key stored locally, UI hidden without a key.
- **Cloud sync:** Supabase email/password auth + cross-device sync (app still works offline/local).
- **Language config:** first-launch Setup (language name + TTS voice).
- **Mobile deploy:** Netlify public URL.
- **CSV:** parent-child import/export via `parent_hangul`; downloadable template from Tools.

---

## 2026-12-08 · feat — Accounts, server sync, Railway hosting, onboarding

- **Server (new):** Express API with Google sign-in, session cookie stored in PostgreSQL, per-user data in one `records` table. Serves the built app from the same service.
- **Sync (new):** every change to a synced table is queued in an outbox and sent in batches. First sign-in in a browser merges local data into the account; later sign-ins pull the account copy. Sign-out sends unsent changes first and refuses to log out if that fails.
- **Local-only data:** AI API keys never leave the browser.
- **Onboarding (new):** mandatory for new accounts (no skip). Steps: language, voice with sample playback, daily new-word goal, starter words (Korean) or a pointer to Vocabulary. Replaces the old Setup screen.
- **Voices:** language-filtered list with sample playback. Robotic novelty and Eloquence voices are hidden everywhere. Voices are ranked by region match, then quality, then on-device availability.
- **Vocabulary and Writing:** `WordForm` (add or edit words with examples) and the Writing log were missing from the repository and have been restored.
- **Supabase removed:** auth, sync, env variables, and `supabase/` folder.
- **Hosting:** moved from Netlify to Railway (Node service and PostgreSQL). Deployment steps in DEPLOY.md.
- **Fixes during testing:** `/api/auth/me` route path; outbox ordering (pending changes are written before a flush); a failed flush no longer blocks later flushes; Dexie hook behaviour on `clear()` verified and documented.
- **Tests:** API routes, sync scenarios (merge, edits, pull, account switch, logout), and voice filtering checked with one-off scripts (not in the repository).
- **Docs:** README, roadmap, codebase summary, documentation index, PDR, and master plan updated to the current state.

## 2026-12-09 · chore — Status check and UX fixes

- **Status by code:** phases 04, 05, 06 confirmed in the source. Phase 06 checklist fully ticked. Phase 04 and 05 done in code; manual passes still open.
- **Phase 07 fixes:** unsaved-changes warning in the writing log; empty state in the tracker; AI-disabled hints shown as visible text (BulkPaste, SongEditor) instead of tooltips; settings path corrected to Tools → AI Settings.
- **Phase 07 still open:** hover rules are only partly wrapped in `@media (hover: hover)`; some Korean-only UI strings are hardcoded; a Sidebar style mutation.
- **Phase 08:** moved to the backlog.
- **Phase 09 (draft):** PDF storage decided: Railway volume.

## 2026-12-09 · fix — Word editing bug and quick UX fixes (local, not pushed yet)

- **Bug fix:** the edit dialog in Vocabulary and Songs passes `{ word, children }` to `WordForm`, but the form expected the word itself. The form opened empty and saving could write a broken record. The form now reads `existing.word`. Examples are still loaded from the database, so editing from Songs (which passes an empty list) does not delete them. This bug is live on Railway until the next push.
- **Consistent numbers:** Practice shows the same daily review count as Today (both use the daily goal).
- **Today:** "words" instead of "entries"; "added this week" counts words only; "Today's review" with "Start review · N"; no "held back by limit"; no WORD and status badges on rows.
- **Practice:** plain-language labels ("Daily review", "Free practice", "Speaking"); clip-art image removed; the conversation mode is hidden when there are no conversations.
- **Vocabulary:** delete button removed from every row; delete is in the edit dialog. Example type column widened so "conjugation" is not cut off.
- **Tools:** CSV format guide collapsed by default.
- **Checked in a browser:** same count on Today and Practice; edit form prefilled with the word and its examples; edited meaning saved; examples kept; delete from the dialog removes the word and its examples.

## 2026-12-09 · feat/fix — Study more, Today design preview, flashcard crash (local, not pushed yet)

- **Critical fix:** every flashcard session crashed on open ("Cannot access 'grade' before initialization"). `gradeRef.current = grade` ran before `grade` was declared. Moved after the declaration. This bug is live on Railway until the next push.
- **Study more:** when the daily review is done, Today (both designs) and the end of a daily review session offer "Learn 5 new words", "Learn 10 new words", and "Review ahead". New helpers in `srs.js`: `extraNewWords`, `reviewAheadQueue`. Component: `StudyMore`.
- **Gamepad illustration** restored on the Daily review card.
- **Design preview (v2):** sidebar switch "New design preview", stored per browser in localStorage. Turns on a new Today screen (`TodayV2`): greeting, one daily task with card count, time estimate and progress, compact stats, "Up next" and "Needs attention". Styles are scoped to `.ks-v2` so the current design is unchanged.
- **Checked in a browser:** v2 Today with cards due and with the goal done; study-more starts a 5-card session; switch returns to the current design; all practice modes open without crashing; grading a card with the keyboard is saved to the account.

## 2026-12-09 · feat — Full design preview, example unlocking, plain-language sessions (local, not pushed yet)

- **Pushed to Railway separately:** only the flashcard crash fix (commit `bf42a2c`). Verified that the live site serves the bundle built from that commit.
- **Examples unlock after the word:** phrases, sentences and conjugations join the daily review only when their word is "reviewing" or "mastered". Examples already in progress keep their schedule. `isChildUnlocked` in `srs.js`; hint in the word form.
- **Design preview (v2), whole app:** new sidebar (`SidebarV2`) with icons and groups (Learn, Library, Progress), a "Start review" button with the due count, Settings and account at the bottom. Content sits on a raised canvas. All screens restyled under `.ks-v2`: page headers, pill buttons, quiet tabs, soft inputs, list rows without numbers, one status signal, row actions on hover, neutral grammar tags, calmer practice cards, new session answer buttons. The current design is unchanged when the switch is off.
- **Sessions in plain language (both designs):** "Daily review" / "Free practice" instead of "SRS Flashcards"; answer buttons show when the card comes back ("tomorrow", "in 6 days") instead of "reset / small / full interval"; the debug line "reps · interval · ease" removed.
- **No emoji (project rule):** speaker, microphone, stop, image icons are inline SVGs; emoji removed from Shadowing speeds, Replay, Explain with AI.
- **Naming:** "Tools & backup" is now "Settings".
- **Checked:** example unlock rule (9 checks), all practice modes open, keyboard grading saves, sidebar "Start review" works from the Practice page, v2 Today states, quick fixes (edit form, delete, counts).

> Going forward, add an entry here after each feature/fix/security change
> (see `.claude/rules/documentation-management.md`).
