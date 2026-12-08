# Phase 02 — AI Features

## Prerequisite
User provides a **Claude API key** (Anthropic) or OpenAI key.
Stored in Dexie `meta` table. Never logged, never sent anywhere except the provider's API.
Setup: Tools → AI Settings (paste key, pick provider, test connection).

## Features (in order of value)

### 1. Auto-generate example sentences
**Where:** WordForm + Browse inline button
- "Generate examples" → Claude returns 2 natural sentences for the word
- Each sentence shown with "Add as child" button — user reviews before saving
- Saves as `type: 'child', subtype: 'sentence'`

### 2. Grammar explanation on demand
**Where:** Grammar → Browse → per-pattern button
- "Explain" → plain-English explanation (3–4 sentences: meaning, when to use, common mistake)
- Shown inline, collapsible
- Cached in Dexie to avoid repeat API calls

### 3. Writing log — AI correction
**Where:** Writing → entry editor
- "Check with AI" → sends Korean text → returns `{corrected, corrections: [{wrong, right, explanation}]}`
- Corrections auto-populated into the corrections array — user reviews each
- Does NOT auto-apply

### 4. Conversation practice *(deferred — separate sub-phase)*

## API cost estimate
< $0.01 per heavy-use session at Claude Haiku pricing.

## Files
- `src/lib/ai.js` — API client (`generateExamples`, `explainGrammar`, `correctWriting`)
- `src/views/Tools.jsx` — AI Settings panel
- `src/views/Vocabulary/WordForm.jsx` — Generate button
- `src/views/Vocabulary/Browse.jsx` — per-row Generate option
- `src/views/Grammar/GrammarBrowse.jsx` — Explain button
- `src/views/Writing/WritingEntry.jsx` — Check with AI button

## Security
- Key stored locally in Dexie meta (same pattern as TTS voice)
- No key = buttons don't appear; no broken UI

## Success criteria
- [ ] API key setup and test works in Tools
- [ ] Generate examples produces usable sentences that save as child entries
- [ ] Grammar explain response is accurate and cached
- [ ] Writing correction populates corrections array correctly
- [ ] All three features degrade gracefully when no key is set

## Effort
~8–10 hours (features 1–3)
