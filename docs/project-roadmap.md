# Korean Learning System — Project Roadmap

> **Living document.** The authoritative, detailed plan lives in
> [`plans/20260601-master/`](../plans/20260601-master/plan.md). This file is the high-level
> summary kept in sync with it.
>
> **Last synced:** 2026-06-05

## Vision

A personal, multi-language (Korean-first) vocabulary and grammar trainer with spaced
repetition, multiple practice modes, song-based learning, a writing log, and optional
AI assistance — running as a Vite + React app on IndexedDB with optional Supabase cloud sync.
**Zero required paid services** (AI is opt-in via the user's own key).

---

## Status at a glance

The original 4-phase "single-file → Vite" upgrade is **complete**, and the app has since grown
well beyond it. Current shipped surface:

- **Dashboard:** Today (streak, due, status breakdown), Stats (heatmap, 7-day forecast,
  progress), Tracker (curriculum checklist import)
- **Learn:** Vocabulary (Browse / WordForm / BulkPaste), Grammar (patterns + fill-in + conversation)
- **Practice:** SRS flashcards, Free flashcards, Match, Test, Write/Type, Pronunciation, Shadowing
- **Resources:** Songs (YouTube + lyric editor + vocab mining), Writing log (with AI correction)
- **System:** Tools (CSV export/import, AI settings, danger-zone wipe)
- **Platform:** IndexedDB (Dexie v5), Supabase auth + cloud sync, Web Speech TTS + speech rec,
  pluggable AI (Gemini / Groq / Anthropic)

---

## Completed phases

| Phase | Title | Status |
|-------|-------|--------|
| — | Project Foundation (Vite + React 18 + Dexie; migrated off single-file `korean_system.jsx`) | ✅ done |
| — | Audio + sentence context (Web Speech API, SpeakButton) | ✅ done |
| — | Practice modes (fill-in, conjugation, pronunciation, shadowing, type) | ✅ done |
| — | Grammar module (notebook-style browser, fill-in, conversation) | ✅ done |
| — | Songs (YouTube embed, lyric editor, add-to-vocab) | ✅ done |
| — | Writing log (entries + AI correction) | ✅ done |
| — | Tracker (curriculum checklist import) | ✅ done |
| 01 | Statistics & SRS forecast | ✅ done |
| 02 | AI features (example gen, grammar explain, writing correction) | ✅ done |
| 03 | Cloud sync + accounts (Supabase) | ✅ done |

> The legacy single file `korean_system.jsx` is retained for reference only; it is **not** the
> running app. The live app is the `src/` tree.

---

## Active phases

Detailed phase docs: [`plans/20260601-master/`](../plans/20260601-master/plan.md).

### Phase 04 — Review Loop & SRS Sustainability — `pending`
[Detail](../plans/20260601-master/phase-04-review-loop.md)
- Daily new-card limit (**user-settable**) + split due count (review vs new)
- "Start review" launches the due SRS session directly (one tap)
- Weak spots surfaced on Today + one-tap focused drill
- Test & Match misses feed back into weak-spot tracking (no SRS interval change)

### Phase 05 — AI-Assisted Capture — `pending`
[Detail](../plans/20260601-master/phase-05-ai-capture.md)
- Bulk enrich: paste bare words → AI meaning/POS/formality/examples → review → import
- Song vocab extraction: extract candidate vocab from lyrics → review → add

---

## Backlog (not scheduled)

| Feature | Notes |
|---------|-------|
| Personal roadmap / TOPIK milestones | Milestone checklist layered on the Tracker |
| Single-word Enrich button | One-click enrich in `WordForm` (subset of Phase 05) |
| Romanization toggle | Deterministic Revised Romanization under hangul for beginners |
| Lyrics auto-fetch / synced karaoke | Best-effort LRClib + YouTube-synced highlight (deferred — flaky K-pop coverage, no clean free API) |
| PWA | Installable, offline-capable |
| Automated Netlify deploy | GitHub-connected auto-rebuild |

---

## Decision log

- **Vite over CRA** — faster dev server, zero-config.
- **Dexie over raw IndexedDB** — cleaner API, `useLiveQuery` React hooks.
- **Web Speech API over external TTS** — free, built-in, supports Korean.
- **AI is opt-in, key stored locally** — no key = AI UI hidden; never synced to cloud.
- **Supabase for sync** — email/password auth + row sync; app still works fully offline/local.
- **Grammar SRS removed** — grammar redesigned as a notebook + targeted drills, not SM-2 cards.
- **Lyrics auto-fetch deferred** (2026-06-05) — no reliable free, CORS-friendly, legal K-pop
  lyrics API; manual paste stays the reliable path. AI vocab extraction chosen instead.

---

## Budget

$0 required. Optional AI usage is billed to the user's own provider key
(≈ <$0.01 per heavy session at Haiku pricing; Gemini/Groq free tiers available).
