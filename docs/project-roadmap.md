# Nexo — Project Roadmap

> **Living document.** The detailed plan lives in [`plans/20260601-master/`](../plans/20260601-master/plan.md).
> This file is the summary kept in sync with it.
>
> **Last updated:** 2026-12-09

## Vision

A personal, multi-language vocabulary and grammar trainer with spaced repetition, practice modes,
songs, a writing log, and optional AI assistance. Accounts through Google; data stored per user.

## Status at a glance

Live at https://nexo-language-learning.up.railway.app (Railway: Node service + PostgreSQL).

- **Learn:** Vocabulary (browse, word form, bulk paste, CSV), Grammar (patterns, fill-in, conversation)
- **Practice:** SRS flashcards, free review, match, test, type, pronunciation, shadowing, fill-in, conjugation
- **Resources:** Songs (YouTube, lyric editor, vocab mining), Writing log (with AI correction)
- **Dashboard:** Today, Stats (heatmap, forecast), Tracker (curriculum checklist)
- **Accounts:** Google sign-in, per-account sync (outbox, merge on first sign-in), mandatory onboarding for new accounts
- **Voice:** language-filtered voice list with sample playback; robotic system voices hidden
- **Tools:** CSV export and import, AI settings, language and voice settings, data wipe

## Completed

| Phase | Title | Status |
|---|---|---|
| — | Foundation: Vite + React 18 + Dexie (from single-file prototype) | done |
| — | Audio and sentence context (Web Speech API) | done |
| — | Practice modes (fill-in, conjugation, pronunciation, shadowing, type) | done |
| — | Grammar module (notebook browser, fill-in, conversation) | done |
| — | Songs (YouTube, lyric editor, add-to-vocab) | done |
| — | Writing log (entries, AI correction) | done |
| — | Tracker (curriculum checklist import) | done |
| 01 | Statistics and SRS forecast | done |
| 02 | AI features (examples, grammar explanation, writing correction) | done |
| 03 | Accounts and cross-device sync (Google sign-in, PostgreSQL on Railway) | done |
| — | Railway hosting (replaced Netlify and Supabase) | done |
| — | Onboarding for new accounts (language, voice, daily goal, starter words) | done |
| — | Voice picker: language filter, sample playback, robotic voices hidden | done |

## Active phases

Status is confirmed against the code (checked 2026-12-09). Details: `plans/20260601-master/`.

| Phase | Title | Status |
|---|---|---|
| 04 | Review loop and SRS sustainability | done in code; manual pass still open |
| 05 | AI-assisted capture | done in code; dedupe for AI rows and manual pass still open |
| 06 | Critical bug fixes | done (verified in code) |
| 07 | UX polish | mostly done; hover rules, Korean display strings, Sidebar style mutation still open |
| 09 | Library (PDFs on a Railway volume, YouTube channels, links) | draft, next up |

Phase 08 (mobile and PWA polish) moved to the backlog.

## Next

1. **Verify the live app end to end:** Google sign-in on Railway, onboarding on a new account, data after reload and on a second device.
2. **Internal UX and UI redesign:** design brief, then Figma mockups for navigation, the Today screen, Vocabulary, Practice, Settings, onboarding, and sign-in. Then implementation. The current look is closer to a demo than to a product.
3. **Public access:** privacy policy page, Google Branding details, move the OAuth app from Testing to In production.
4. **Hosting:** decide on a paid Railway plan once the free trial ends.
5. **Tools:** move the voice picker in Tools to the new component (it still uses the old list).

## Backlog

| Feature | Notes |
|---|---|
| Server-side natural voices | Cloud TTS for more natural speech, needs a new server route and a cost decision |
| Personal roadmap and TOPIK milestones | Milestone checklist layered on the Tracker |
| Romanization toggle | Revised Romanization under hangul for beginners |
| Mobile and PWA polish (phase 08) | Swipe gestures, safe-area insets, offline banner, icon set, haptics |
| Lyrics auto-fetch and synced karaoke | Deferred: no reliable free, legal lyrics source |
| Capacitor (native iOS) | Revisit if PWA is not enough; needs an Apple developer account |

## Decision log

- **Vite over CRA:** faster dev server, zero config.
- **Dexie over raw IndexedDB:** clean API and `useLiveQuery` hooks.
- **Local-first data:** IndexedDB is the working copy; the server holds the account copy and sync runs through an outbox. The app works offline.
- **Express + PostgreSQL on Railway:** one hosting platform for the app and the database, replacing Netlify and Supabase.
- **Google sign-in with server sessions:** no tokens stored in the browser; sessions live in PostgreSQL.
- **Web Speech API for voices:** free and built in. Robotic system voices are hidden; better voices depend on what the device has installed.
- **AI is opt-in with a local key:** no key means no AI UI, and the key is never synced.
- **Grammar SRS removed:** grammar is a notebook with targeted drills.
- **Lyrics auto-fetch deferred:** no reliable free, legal K-pop lyrics API; manual paste stays.
- **Mandatory onboarding for new accounts:** no skip, because language, voice, and pace define how the app behaves.

## Budget

Hosting: Railway trial ($5 credit for 30 days), then a paid plan. Google sign-in and Web Speech are free. AI is optional and billed to the user's own provider key.
