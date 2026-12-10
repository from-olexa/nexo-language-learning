# Codebase Summary

> Last updated: 2026-12-08. Describes the code as it is now. Older single-file and Supabase
> details were removed.

## Stack

- **Client:** Vite 6, React 18, Dexie 4 (IndexedDB), dexie-react-hooks, vite-plugin-pwa
- **Server:** Node 20+, Express 5, express-session with connect-pg-simple, pg (PostgreSQL)
- **Hosting:** Railway. One Node service (`npm ci && npm run build`, start `npm start`) and one PostgreSQL service.

## Top-level layout

```
server/                 Express API and static hosting
src/                    React client (entry: main.jsx -> App.jsx)
docs/                   Project documentation
plans/                  Master plan and phase documents
vocab-packs/            CSV starter packs (not loaded by the app yet)
public/                 Static assets (icons, illustrations)
supabase/               Removed. Do not restore.
korean_system.jsx       Legacy single-file prototype. Do not edit.
```

## Server (`server/`)

| File | Role |
|---|---|
| `index.js` | Starts the app. Checks required env vars, sets up sessions, mounts `/api/auth` and `/api/data`, serves `dist/` and the SPA fallback. |
| `auth.js` | Google OAuth authorization code flow: `/api/auth/google`, `/callback`, `/me`, `/logout`. Stores the user in `users`. |
| `data.js` | `GET /api/data` returns all records per store. `POST /api/data/batch` applies ordered `upsert`, `delete`, and `clear` operations in one transaction. Only the stores in `STORES` are accepted. |
| `db.js` | PostgreSQL pool (`DATABASE_URL`, SSL only if `DATABASE_SSL=true`) and schema creation (`users`, `records`). |

Required environment variables: `DATABASE_URL`, `SESSION_SECRET`, `GOOGLE_CLIENT_ID`,
`GOOGLE_CLIENT_SECRET`, `PUBLIC_URL`. See `.env.example` and `DEPLOY.md`.

## Client (`src/`)

### Entry and shell

| File | Role |
|---|---|
| `main.jsx` | Mounts React, wraps the app in `ErrorBoundary` and `AuthProvider`. |
| `App.jsx` | Root state, navigation (hash routes), toasts. Shows Loading while the session and sync start, `AuthPage` when logged out, `Onboarding` when the account has no language yet, otherwise the views. |
| `constants.js` | Navigation items, language list, POS and formality options. |
| `components/Sidebar.jsx` | Navigation, language label, due badge, dark mode toggle, signed-in email and Sign out. |
| `components/VoicePicker.jsx` | Voice list filtered by language, quality labels, sample playback, tip for installing better voices. |

### Accounts and sync

| File | Role |
|---|---|
| `contexts/AuthContext.jsx` | Checks `/api/auth/me` on load, starts sync, exposes `user`, `syncing`, `logout`. |
| `views/AuthPage.jsx` | Login screen with "Continue with Google" and error messages from the callback. |
| `lib/api.js` | Fetch wrapper for `/api`. Session is a cookie. |
| `lib/cloudSync.js` | Sync engine. Dexie hooks (creating, updating, deleting) queue ops in the `outbox` table. `flushOutbox` sends them in batches. `pullFromServer` replaces local synced data. `startSync` and `stopSync` handle login and logout. |

Synced tables: `entries`, `grammarPatterns`, `songs`, `writingLog`, `trackerItems`, `meta`.
Local-only meta keys (never sent): `ai_api_key`, `ai_provider`, `_synced_user`.

### Data layer

| File | Role |
|---|---|
| `db/database.js` | Dexie database `KoreanLearningSystem`, schema v6 (adds `outbox`). |
| `db/migrate-legacy.js` | One-time import of data from the old single-file prototype. |
| `hooks/useEntries.js` | Vocabulary entries: add, update, upsert with children, delete, clear. |
| `hooks/useMeta.js` | Settings: language, voice, daily goal, activity dates, dark mode. |
| `hooks/useGrammar.js`, `useSongs.js`, `useWriting.js`, `useTracker.js` | CRUD for each resource. |
| `hooks/useAISettings.js` | AI provider and key (local only). |
| `lib/srs.js` | SM-2 scheduling, due queue, status changes. |
| `lib/parsers.js` | Indented bulk text and CSV parsing and export. |

### Views

| Area | Files |
|---|---|
| Onboarding | `views/Onboarding.jsx`: four steps (language, voice, daily goal, start). No skip. |
| Today and Stats | `views/Today.jsx`, `views/Stats.jsx` |
| Vocabulary | `views/Vocabulary/index.jsx`, `Browse.jsx`, `WordForm.jsx` (add/edit word with examples), `BulkPaste.jsx` |
| Grammar | `views/Grammar/index.jsx`, `GrammarBrowse.jsx`, `GrammarForm.jsx`, `GrammarFillSession.jsx`, `GrammarConversationSession.jsx`, `GrammarSession.jsx` |
| Practice | `views/Practice/index.jsx`, `SessionSetup.jsx`, `FlashcardsSession.jsx`, `MatchSession.jsx`, `TestSession.jsx`, `TypeSession.jsx`, `PronunciationDrill.jsx`, `ShadowingMode.jsx`, `FillInSentence.jsx`, `ConjugationDrill.jsx` |
| Songs | `views/Songs/index.jsx`, `SongList.jsx`, `SongEditor.jsx`, `LyricLine.jsx`, `YouTubePlayer.jsx` |
| Writing log | `views/Writing.jsx` (AI correction stored with the entry; corrected full text shown only while editing) |
| Tracker | `views/Tracker/index.jsx`, `TrackerChecklist.jsx`, `TrackerImport.jsx` |
| Tools | `views/Tools.jsx` (CSV, language and voice settings, data wipe), `views/AISettings.jsx` |
| Other | `views/Placeholder.jsx` (coming soon screen) |

### Speech and voices

| File | Role |
|---|---|
| `lib/voices.js` | Voice selection: hides robotic novelty and Eloquence voices, sorts by language match and quality, sample phrases per language, `speakSample`. |
| `lib/audio.js` | Speaks with the saved voice (`configureAudio`, `speak`, `stopSpeech`). |
| `lib/speech.js` | Speech recognition for pronunciation drills. |
| `lib/starter-data.js` | Starter set of Korean words with examples, used by onboarding. |

### Styles

All CSS is in `src/styles/globals.css`, with class prefix `ks-` and color tokens on `.ks-root`.
Light and dark themes are defined there. Korean text uses the `ks-kr` class.

## Tests and checks

No test runner is configured in `package.json`. Checks used during development were run as
one-off scripts outside the repository:

- API routes: auth guards, per-user isolation, validation, batch limits.
- Sync: first sign-in merge, edits and deletes, pull, account switch, logout with unsent changes.
- Voices: language filtering and robotic-voice hiding, checked against a real macOS voice list.

Consider adding these as project tests before the next larger change.
