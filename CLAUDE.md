# CLAUDE.md

Guidance for Claude Code when working in this repository.

## Project overview

**Nexo** — a multi-language vocabulary & SRS learning system. Branded "Nexo" in the UI.
Built with **Vite + React 18 + Dexie (IndexedDB)**. Entry point: `src/main.jsx` → `src/App.jsx`.
Deployed to Netlify. Optional **Supabase** cloud sync (email/password auth, cross-device).

> `korean_system.jsx` in the root is a **legacy snapshot only** — do not edit it.

## Persistence

All data lives in **IndexedDB via Dexie** (`src/db/database.js`, currently schema v5).

| Table | Purpose |
|-------|---------|
| `entries` | Vocabulary words + child entries (phrases/sentences/conjugations) |
| `grammarPatterns` | Grammar pattern notes (no SRS) |
| `songs` | Song records with YouTube URL + lyrics |
| `writingLog` | Free-writing journal entries |
| `trackerItems` | Learning milestone checklist items |
| `meta` | Key-value store: `language`, `tts_voice`, `activity_dates`, `new_per_day`, `ai_*` |

No `window.storage` API — that was the old single-file prototype. Use Dexie hooks (`useLiveQuery`) or the custom hooks in `src/hooks/`.

## Data model

Every vocabulary item is an **entry** (`src/lib/srs.js → createEntry()`):

```
type: 'word' | 'child'
subtype: null | 'phrase' | 'sentence' | 'conjugation'   // child entries only
parent_id: null | uuid
hangul, meaning, part_of_speech, formality, notes, tags[]
status: 'new' | 'learning' | 'reviewing' | 'mastered'
srs_interval_days, srs_ease_factor, srs_repetitions, srs_next_due, miss_count
```

Words are top-level (`type:'word'`, `parent_id:null`). Children link to words via `parent_id`. Children have independent SRS state.

All entries live in a flat array. Children are grouped on the fly with `useMemo` → `childrenByParent`.

## SRS algorithm (`src/lib/srs.js`)

`applySM2(item, quality)` — SM-2. Quality: 1 (miss), 3 (hard), 5 (knew it).
`isDue(entry)` — checks `srs_next_due.slice(0,10) <= todayKey()`.
`isLeech(entry)` — `miss_count >= 3 && status !== 'mastered'`.
`buildDueQueue(entries, dailyLimit)` — reviews first, new cards fill remaining slots up to limit.

Grammar patterns do **not** have SRS sessions — `grammarPatterns.srs_next_due` is vestigial.

## Component hierarchy

```
App                    ← root state, storage I/O, toasts, language context
  Sidebar              ← nav with NavIcon SVGs + language label + due badge
  Today                ← streak, stats, due queue preview, weak spots (leeches)
  Stats                ← activity heatmap, 7-day forecast bar chart, progress breakdown
  Tracker              ← milestone checklist (import, toggle, custom items)
  Vocabulary           ← tab: Browse | Add word | Bulk paste
    Browse             ← filterable list; inline edit/delete modals
    WordForm           ← add/edit word + phrase/sentence children
    BulkPaste          ← indented text parser → preview → bulk import
  Grammar              ← tab: Browse | Add pattern (no SRS)
    GrammarBrowse
    GrammarForm
  Practice             ← mode picker → SessionSetup → active session
    FlashcardsSession  ← SRS mode (SM-2 writes) + free review mode
    MatchSession       ← timed pair-matching, 6 pairs/round
    TestSession        ← MC / type / true-false; graded at end
    TypeSession        ← see translation → type target word
    PronunciationDrill ← Chrome speech recognition scoring
    ShadowingMode      ← listen + repeat (phrases/sentences)
    GrammarSession     ← conversation-completion using grammar patterns
  Songs                ← YouTube embed + lyrics editor + add-to-vocab
  Writing              ← free-writing journal with AI correction
  Tools                ← CSV export/import, language config, cards-per-day, sync, wipe
  Setup                ← first-launch: pick language + TTS voice
  AuthPage             ← Supabase email/password login (only when Supabase configured)
```

## Key patterns

**Mutating entries**: always go through `addEntry`, `addEntries`, `updateEntry`, `upsertWordWithChildren`, or `deleteEntry` in `src/hooks/useEntries.js` — these call `markActivity()` for streak tracking.

**Deleting a word**: `deleteEntry(id)` also removes all children with matching `parent_id`.

**Editing a word with children**: use `upsertWordWithChildren(word, children[])`.

**Bulk import**: `parseIndentedBulk(text)` or `parseCSV(text)` in `src/lib/parsers.js`.

**Language context**: `useLanguage()` from `src/contexts/LanguageContext.js` → `{ language, tts_voice }`.

## Style system

All CSS in `src/styles/globals.css`. Class prefix `ks-`. Color tokens as CSS custom properties on `.ks-root`.

Key classes: `ks-card`, `ks-btn`, `ks-btn-ghost`, `ks-btn-danger`, `ks-input`, `ks-select`, `ks-pill`, `ks-tab`, `ks-word-row`, `ks-flash`, `ks-modal-bg / ks-modal`, `ks-toast`.

Korean (and other CJK/target script) text: `.ks-kr` → `Noto Sans KR`. Body: `Plus Jakarta Sans`. Display headings: `Bricolage Grotesque`.

**Design rules**: no emojis — use inline SVGs. Palette: lavender accent (`#e3c9ff`), black (`#1a1a22`), white. Hover on primary elements: lavender fill + black border.

## AI layer (`src/lib/ai.js`)

Pluggable: Gemini / Groq / Anthropic. API key stored in Dexie `meta` (local only, never synced). UI for AI features is hidden when no key is set.

## Cloud sync (`src/lib/cloudSync.js`)

Supabase credentials live in `.env` (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`). When not configured, `supabase` is `null` and all auth/sync UI is hidden — app works fully offline.

## Migration

`src/db/migrate-legacy.js` — runs on startup; converts old v1 `type:'phrase'` entries to `type:'child', subtype:'phrase'`.
