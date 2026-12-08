# Korean Learning System — Codebase Summary

> **Synced:** 2026-06-05. The app is the modular Vite + React `src/` tree below.
> `korean_system.jsx` (2,577 lines) is a **legacy reference snapshot only** — not the running app.

## File Inventory

### Current State (live app)
- **Entry point:** `src/main.jsx` → `src/App.jsx` (root, was `KoreanSystem`)
- **Build:** Vite (`npm run dev` / `npm run build`); `index.html` + `vite.config.js`
- **Storage:** IndexedDB via Dexie (`src/db/database.js`, schema v5)
- **Cloud:** optional Supabase auth + sync (`src/lib/supabase.js`, `src/lib/cloudSync.js`, `src/contexts/AuthContext.jsx`)
- **Styles:** `src/styles/globals.css` (`.ks-` prefix)

```
korean-learning-system/
├── index.html, vite.config.js, package.json
├── src/
│   ├── main.jsx, App.jsx, constants.js
│   ├── styles/globals.css
│   ├── db/            database.js (Dexie v5), migrate-legacy.js
│   ├── lib/           srs.js, parsers.js, utils.js, ai.js, audio.js, speech.js,
│   │                  supabase.js, cloudSync.js, starter-data.js, starter-grammar.js,
│   │                  trackerParser.js
│   ├── hooks/         useEntries, useMeta, useGrammar, useSongs, useWriting,
│   │                  useTracker, useAISettings
│   ├── contexts/      AuthContext, LanguageContext
│   ├── components/    Sidebar, PageHeader, Stat, SpeakButton, ui/Field
│   └── views/         Today, Stats, Tracker/, Vocabulary/, Grammar/, Practice/,
│                      Songs/, Writing/, Tools, Setup, AuthPage, AISettings, Placeholder
└── korean_system.jsx   # legacy reference snapshot (not used at runtime)
```

### Dexie schema (v5)
`entries` · `grammarPatterns` · `songs` · `writingLog` · `trackerItems` · `meta`
(`meta` keys: `activity_dates`, `language`, `tts_voice`, `autoplay_audio`, `ai_provider`, `ai_api_key`).

---

## Component Map (Current)

### Root
- **`App()`** — App shell: hash-routed view state, toast, sidebar, auth/loading guards,
  entry/meta CRUD wiring (`useEntries`, `useMeta`), `LanguageContext` provider.

### Views (view-specific containers)
- **`Sidebar`** — Navigation (grouped: Dashboard / Learn / Practice / Resources / System), due badges
- **`Today`** — Streak, due count, status breakdown, due preview, Start review
- **`Stats`** — Activity heatmap, 7-day SRS forecast, progress snapshot
- **`Tracker`** — Curriculum checklist import + checklist
- **`Vocabulary`** — `Browse` / `WordForm` (word + phrase/sentence/conjugation children; AI example gen) / `BulkPaste`
- **`Grammar`** — `GrammarBrowse` (+ AI explain) / `GrammarForm` / `GrammarSession` (fill-in, conversation)
- **`Practice`** — `SessionSetup` + modes: `FlashcardsSession` (SRS / free), `MatchSession`,
  `TestSession`, `TypeSession`, `PronunciationDrill`, `ShadowingMode`
- **`Songs`** — `SongList` / `SongEditor` (YouTube embed, lyric editor, line notes, add-to-vocab)
- **`Writing`** — `WritingList` / `WritingEntry` (+ AI correction)
- **`Tools`** — CSV export/import, AISettings, danger-zone wipe
- **`Setup`** / **`AuthPage`** — first-launch language config / Supabase auth

### AI surface (`src/lib/ai.js`)
Pluggable provider (Gemini / Groq / Anthropic). Used in WordForm (examples), GrammarBrowse
(explain), WritingEntry (correction). Hidden entirely when no API key is set.

### Reusable Components
- **`PageHeader`** — Title + optional subtitle + right slot
- **`Stat`** — Display number + label (for Today dashboard)
- **`Field`** — Labeled input wrapper (for forms)

---

## Data Flow

### Storage Architecture (Current — IndexedDB via Dexie v5)

```
IndexedDB: KoreanLearningSystem
  ├─ entries          id, type, subtype, parent_id, status, srs_next_due, date_added
  ├─ grammarPatterns  id, level, type, status, srs_next_due, date_added
  ├─ songs            id, title, artist, date_added
  ├─ writingLog       id, date_added
  ├─ trackerItems     id, level, category, order
  └─ meta             key → value (activity_dates, language, tts_voice,
                      autoplay_audio, ai_provider, ai_api_key)
```

Optional **Supabase** cloud sync mirrors rows when a user is signed in
(`src/lib/cloudSync.js`); the app is fully functional offline/local without it.

### Legacy migration
`src/db/migrate-legacy.js` one-time imports old `window.storage` keys
(`korean_vocab_v2/_v1`) into Dexie when present and the DB is empty.

### Component State Flow

```
App
  ├─ view: 'today' | 'stats' | 'tracker' | 'vocab' | 'grammar' |
  │        'practice' | 'songs' | 'writing' | 'tools'   (hash-routed)
  ├─ entries: Entry[]            (useEntries → useLiveQuery)
  ├─ meta / language / tts_voice (useMeta)
  ├─ toast, sidebarOpen, showMore
  └─ handlers: navigate, handleAddEntry, handleUpdateEntry,
     handleDeleteEntry, handleUpsertWordWithChildren, flash
```

---

## Key Functions Reference

### SRS Algorithm

#### `applySM2(item, quality) → updatedItem`
Implements SM-2 spaced repetition scheduling.

**Parameters:**
- `item`: Entry object with `srs_repetitions`, `srs_ease_factor`, `srs_interval_days`
- `quality`: 1 (missed), 3 (hard), 5 (knew it)

**Returns:** Updated entry with new `srs_ease_factor`, `srs_interval_days`, `srs_repetitions`, `srs_next_due`, `last_reviewed`, `status`

**Logic:**
- Quality ≥ 3 → increment reps, increase interval
- Quality < 3 → reset reps to 0, interval to 1
- Ease factor adjusts: `ef + (0.1 - (5 - q) × (0.08 + (5 - q) × 0.02))`

#### `isDue(entry) → boolean`
True if `srs_next_due <= now`

### Parsing & I/O

#### `parseIndentedBulk(text) → Entry[]`
Parses indented text format for bulk import.

**Format:**
```
word_hangul | meaning | pos | formality | notes | tags
  p | phrase_hangul | phrase_meaning | formality | notes | tags
  s | sentence_hangul | sentence_translation
```

Returns array of entries (words with attached children).

#### `parseCSV(text) → Entry[]`
Parses CSV with headers: `id, type, subtype, parent_id, hangul, meaning, part_of_speech, formality, notes, tags, status, date_added, last_reviewed, srs_interval_days, srs_repetitions, srs_ease_factor`

#### `toCSV(entries) → string`
Serializes all entries to CSV with headers.

#### `downloadFile(filename, content)`
Triggers browser download dialog.

### Utilities

#### `uuid() → string`
Generates UUID v4.

#### `nowISO() → string`
Returns current timestamp in ISO 8601 format.

#### `todayKey() → string`
Returns YYYY-MM-DD string for today's date.

#### `computeStreak(entries, meta) → number`
Counts consecutive days with ≥1 review (via `activity_dates` list).

#### `shuffle(arr) → arr`
In-place Fisher-Yates shuffle.

#### `createEntry(partial) → Entry`
Factory: merges partial fields with defaults (new status, now timestamp, 2.5 ease, etc.)

#### `migrateLegacy(entries) → Entry[]`
One-time migration: type='phrase' → type='child', subtype='phrase'

---

## Entry Object Structure

```js
{
  id: uuid(),                           // Unique identifier
  type: 'word' | 'child',              // Top-level or child
  subtype: null | 'phrase' | 'sentence', // Child type
  parent_id: null | uuid,              // Link to parent word
  hangul: string,
  meaning: string,
  part_of_speech: string,
  formality: '' | 'casual' | 'polite' | 'formal' | 'honorific' | 'mixed',
  notes: string,
  tags: string[],
  status: 'new' | 'learning' | 'reviewing' | 'mastered',
  date_added: ISO string,
  last_reviewed: ISO string | null,
  srs_interval_days: number,
  srs_ease_factor: number,        // Default: 2.5
  srs_repetitions: number,
  srs_next_due: ISO string,
}
```

---

## CSS Architecture

All styles are in a single `styles` string constant (embedded in JSX). Selectors use `.ks-` prefix.

### Layout
- **`.ks-root`** — Main container, 100vh flex, color/spacing custom properties
- **`.ks-sidebar`** — Fixed 248px column, sticky scroll
- **`.ks-main`** — Flex: 1, padding, overflow-y auto

### Components
- **`.ks-card`** — Surface with border and padding
- **`.ks-btn`** — Primary button (accent background)
- **`.ks-btn-ghost`** — Transparent button
- **`.ks-input`, `.ks-textarea`** — Form fields
- **`.ks-modal`**, **`.ks-modal-bg`** — Backdrop + centered box
- **`.ks-toast`** — Fixed bottom toast notification

### Responsive
- `@media (max-width: 860px)` — Sidebar becomes fixed overlay
- `@media (max-width: 640px)` — Reduce stat numbers, adjust grid

### Typography & Color
- **Fonts:** Plus Jakarta Sans (body), Noto Sans KR (Korean), Fraunces (display)
- **Colors:** CSS custom properties: `--accent`, `--green`, `--red`, `--text`, `--border`, etc.

---

## External Dependencies

### Current (Runtime)
- **React** (built-in via JSX import)
- No other runtime dependencies

### Post-Phase-01 (Target)
- `dexie` — Browser database (IndexedDB wrapper)
- `dexie-react-hooks` — React hooks for Dexie queries

### Development (Post-Phase-01)
- `@vitejs/plugin-react` — Vite plugin for JSX
- `jest`, `@testing-library/react` — Testing (Phase 2+)

---

## Common Patterns

### Entry CRUD (Post-Phase-01)
```js
const { entries, addEntry, updateEntry, deleteEntry } = useEntries();
await addEntry({ hangul: '한글', meaning: 'example' });
await updateEntry(id, { status: 'learning' });
await deleteEntry(id);
```

### SRS Update (Post-Phase-01)
```js
const item = entries.find(e => e.id === id);
const updated = applySM2(item, quality); // 1, 3, or 5
await updateEntry(id, updated);
```

### Filter & Display
```js
const filtered = entries.filter(e => e.status === 'learning');
const due = entries.filter(isDue);
const byParent = entries.reduce((acc, e) => {
  if (e.parent_id) (acc[e.parent_id] ||= []).push(e);
  return acc;
}, {});
```

---

## Testing Strategy (Planned)

| Area | Tool | Focus |
|------|------|-------|
| SRS Algorithm | Jest | Edge cases: quality 1/3/5, ease factor bounds |
| Parsers | Jest | Valid/invalid CSV, indented text edge cases |
| Components | React Testing Library | User interactions (click, input, filter) |
| E2E | Playwright | Full session: add → practice → export |

---

## File Size Management

**Current:** 2,577 lines in one file (tight but manageable).

**Post-Phase-01 Target:**
- No single file exceeds 200 lines
- Components: 40–100 lines
- Utilities: 30–80 lines
- Hooks: 50–120 lines
- Views: 150–250 lines (may split further if needed)

Split strategy: Extract utilities → hooks → components → views.
