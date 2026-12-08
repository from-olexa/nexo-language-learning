# Korean Learning System — Master Plan

status: active
updated: 2026-06-16

---

## Completed

| Area | Notes |
|------|-------|
| Project Foundation | Vite + React 18 + Dexie, migrated from single-file `korean_system.jsx` |
| Audio / TTS | Web Speech API, SpeakButton on every card and row |
| Practice modes | Fill-in-blank, Conjugation Drill, Pronunciation Drill, Shadowing |
| Grammar module | Pattern browser, fill-in-blank, conversation practice |
| Songs | YouTube embed, lyrics editor, line notes, add-to-vocab, TOPIK level tag |
| CSV cleanup | Parent-child import/export via `parent_hangul` column; Formality Drill removed |
| Speaking & output | Pronunciation drill, Shadowing mode, Writing log with corrections |
| Language config | First-launch Setup screen: language name + TTS voice picker |
| Mobile deploy | Netlify deploy; public URL; works on any device |
| Grammar redesign | Notebook-style redesign; SRS removed from grammar patterns |
| Pronunciation fix | Mic / SpeechRecognition issues resolved |
| Writing log redesign | Entry flow redesigned |
| CSV template | Downloadable example CSV from Tools |
| Statistics & forecast | Stats page: activity heatmap, 7-day SRS forecast, progress snapshot |
| AI features | Pluggable provider (Gemini/Groq/Anthropic); example generation, grammar explain, writing correction |
| Cloud sync + accounts | Supabase email/password auth, cross-device sync |

---

## Upcoming

| # | Phase | Status |
|---|-------|--------|
| 01 | [Statistics & SRS Forecast](phase-01-statistics-forecast.md) | done |
| 02 | [AI Features](phase-02-ai-features.md) | done |
| 03 | Cloud sync + accounts — Supabase email/password auth, cross-device sync | done |
| 04 | [Review Loop & SRS Sustainability](phase-04-review-loop.md) | done |
| 05 | [AI-Assisted Capture](phase-05-ai-capture.md) | done |
| 06 | [Critical Bug Fixes](phase-06-bug-fixes.md) | done |
| 07 | [UX Polish](phase-07-ux-polish.md) | done |
| 08 | [Mobile & PWA Polish](phase-08-mobile-pwa.md) | pending |

### Phase 04 — Review Loop & SRS Sustainability
Daily new-card limit (user-settable) · split due count (review vs new) · one-tap "Start review" ·
weak spots surfaced on Today + one-tap drill · Test & Match misses feed back into weak-spot tracking.

### Phase 05 — AI-Assisted Capture
Bulk enrich (paste bare words → AI meaning/POS/formality/examples → review → import) ·
Song AI vocab extraction (extract candidate vocab from lyrics → review → add).

### Phase 06 — Critical Bug Fixes
Error boundary · useMeta JSON safety · MatchSession double-miss + timer leak ·
FlashcardsSession stale keyboard handler · ai.js fetch timeout · SongEditor index bounds.

### Phase 07 — UX Polish
Progress bar in TypeSession · AI button disabled-state explanations · Browse modal close button ·
Unsaved-changes warnings · empty/loading states · hover guards for touch · aria-labels · language context strings.

### Phase 08 — Mobile & PWA Polish
Swipe gestures on flashcards · safe-area insets (toast above home indicator) · 44px touch targets ·
offline banner + fallback · icon set expansion · haptic feedback · swipe-to-open sidebar.

---

## Later (backlog)

| Feature | Notes |
|---------|-------|
| Personal roadmap / TOPIK milestones | Milestone checklist layered on the Tracker |
| Romanization toggle | Deterministic Revised Romanization under hangul for beginners |
| Lyrics auto-fetch / synced karaoke | Best-effort LRClib fetch + YouTube-synced highlight (deferred — flaky K-pop coverage) |
| Capacitor (native iOS) | Wrap PWA in Capacitor for true native .ipa — needs Apple Dev account ($99/yr). Revisit if PWA feels insufficient. |
| Automated Netlify deploy | Connect GitHub repo → auto-rebuild on push, no manual drag-drop |
