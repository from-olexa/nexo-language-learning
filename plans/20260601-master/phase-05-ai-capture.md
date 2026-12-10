# Phase 05 — AI-Assisted Capture

status: done
updated: 2026-06-15

## Context Links
- Master plan: [plan.md](plan.md)
- AI client: `src/lib/ai.js`
- Capture surfaces: `src/views/Vocabulary/BulkPaste.jsx`, `src/views/Songs/SongEditor.jsx`
- Origin: brainstorm session 2026-06-05 (whole-project UX review)

## Overview
- **Priority:** High — the practice engine is starved by manual data entry; this removes the
  two heaviest capture chores.
- **Status:** Done in code. Dedupe for AI rows and the manual pass are still open.
- Today every meaning, part-of-speech, formality, and example is hand-typed. Two AI helpers
  turn "point at Korean → get a reviewable draft" into reality.

## Key Insights
- The AI layer already exists (`callAI` router over Gemini/Groq/Anthropic) and three structured
  endpoints already return JSON. Both new features are the **same shape**: prompt → JSON array
  of candidate entries → user reviews → bulk add. Reuse `stripFences` + `JSON.parse`.
- `BulkPaste` already has a paste → preview → import flow; add a "bare words (AI)" mode rather
  than a separate screen.
- `SongEditor` already has add-to-vocab plumbing (`onSaveWord`, `addedWords`); extraction just
  pre-fills candidates instead of the user selecting one word at a time.
- AI features must stay **invisible without an API key** (existing pattern: `apiKey && ...`).

## Requirements
### Functional
1. **Bulk enrich.** In `BulkPaste`, a mode where the user pastes newline-separated *bare*
   target-language words. AI returns `{hangul, meaning, part_of_speech, formality, sentences[]}`
   per word. Show the existing editable preview; import accepted rows via `addEntries`.
2. **Song vocab extraction.** In `SongEditor`, an "✨ Extract vocab" action sends the song's
   Korean lines and gets back candidate words (base forms, deduped) with meaning + POS +
   formality. User checks the ones to keep; each saved as a `word` entry via `onSaveWord`.

### Non-functional
- Chunk large inputs (~20 words per request) to stay within `max_tokens`.
- Graceful errors (reuse the inline error style already in `WordForm`).
- No feature appears when `apiKey` is empty.

## Architecture
- **`src/lib/ai.js` additions:**
  - `enrichWords(provider, apiKey, language, words[])` → `[{hangul, meaning, part_of_speech,
    formality, sentences:[{hangul,meaning}]}]`. Chunk internally; concat results.
  - `extractVocabFromLyrics(provider, apiKey, language, lyricsText)` → `[{hangul, meaning,
    part_of_speech, formality}]` of the notable/useful words.
- **Mapping:** map enrich/extract results onto `createEntry(...)` words (and `sentences` →
  `type:'child', subtype:'sentence'` children) before insert — reuse `WordForm`'s child build.
- **No shared review component yet** (YAGNI). If a third consumer appears, extract a
  `CandidateReview` list then.

## Related Code Files
**Modify**
- `src/lib/ai.js` — add `enrichWords`, `extractVocabFromLyrics`
- `src/views/Vocabulary/BulkPaste.jsx` — "bare words (AI)" mode + enrich call + preview
- `src/views/Songs/SongEditor.jsx` — "Extract vocab" button + candidate checklist modal
**Create**
- (none required initially)

## Implementation Steps
1. `ai.js`: implement `enrichWords` with a strict JSON contract and chunking; implement
   `extractVocabFromLyrics`. Both return parsed arrays; throw on malformed JSON.
2. `BulkPaste.jsx`: add a toggle between "structured paste" (current) and "bare words (AI)".
   In AI mode: textarea of words → "✨ Enrich" → loading → map results into the existing
   preview structure → user edits → Import.
3. `SongEditor.jsx`: add "✨ Extract vocab" near the Vocab panel (only when `apiKey`). On
   click, send `lines.filter(l => !l.isSection).map(l => l.korean)` joined → modal checklist
   of candidates → "Add selected" loops `onSaveWord(word, [])`.
4. Dedupe extraction against words already in vocab / `addedWords`.

## Todo List
- [x] `ai.js`: `enrichWords` (+ chunking)
- [x] `ai.js`: `extractVocabFromLyrics`
- [x] BulkPaste: AI bare-words mode + preview reuse
- [x] SongEditor: Extract vocab button + checklist modal
- [ ] Dedupe + graceful empty/error states
- [ ] Manual pass: paste 10 bare words → enriched draft; extract from a song → add 5 words

## Success Criteria
- [ ] Pasting bare words produces editable, accurate enriched rows that import as words
      (with example-sentence children when returned).
- [ ] Song extraction returns relevant base-form vocab; selected items save as word entries.
- [ ] Neither feature appears without an API key; errors show inline, never crash the view.
- [ ] Large inputs are chunked and complete without truncation.

## Risk Assessment
- **Model returns prose / broken JSON** → strict prompt + `stripFences`; on parse failure show
  a retry-able error, import nothing.
- **Cost/latency on big lists** → chunk + show progress ("enriching 20…"); cap per request.
- **Duplicate words** → dedupe by `hangul` against existing entries before insert.

## Security Considerations
- API key stays in Dexie `meta` (local only), same as today. No key is ever sent anywhere but
  the chosen provider. No lyrics or words are persisted server-side by this app.

## Next Steps
- Depends on: nothing (AI layer already present).
- Optional follow-on: single-word "Enrich" button in `WordForm` (same `enrichWords` of length 1).
