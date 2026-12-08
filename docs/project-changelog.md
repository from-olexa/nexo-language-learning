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

> Going forward, add an entry here after each feature/fix/security change
> (see `.claude/rules/documentation-management.md`).
