---
phase: 07
title: UX Polish
status: pending
priority: medium
updated: 2026-06-16
depends_on: phase-06-bug-fixes
---

## Overview

Interface improvements found in the June 2026 audit. Goal: the app should feel finished and obvious to a new user, not prototype-y. No feature additions — only clarity, consistency, and quality-of-life fixes.

## Related Files

| File | Issue |
|------|-------|
| `src/views/Practice/TypeSession.jsx` | No progress bar — can't tell where you are in a session |
| `src/views/Vocabulary/WordForm.jsx` | AI buttons greyed with no explanation why |
| `src/views/Vocabulary/Browse.jsx` | Modal accidentally closes on inner click |
| `src/views/Songs/SongEditor.jsx` | No "unsaved changes" warning on navigate away |
| `src/views/Writing/WritingEntry.jsx` | No "unsaved changes" warning on navigate away |
| `src/views/Tracker/index.jsx` | No empty state, no loading state |
| `src/views/Grammar/GrammarBrowse.jsx` | No loading state during AI explain |
| `src/styles/globals.css` | 80+ `:hover` rules fire as stuck highlights on touch screens |
| `src/components/Sidebar.jsx` | No aria-label on toggle; inline style mutation |
| Multiple | Hardcoded "Korean" strings instead of using `language` context |
| Multiple | aria-label missing on all icon-only buttons |

---

## Implementation Steps

### 1. Progress bar in TypeSession (`src/views/Practice/TypeSession.jsx`)
- Add a thin progress bar at the top of the session card
- `(idx + 1) / items.length * 100` percent fill
- Use existing `ks-pill` or a new simple bar element — no new dependencies

### 2. AI button disabled states (`src/views/Vocabulary/WordForm.jsx`, `BulkPaste.jsx`)
- When button is disabled due to missing hangul: show `<span>` tooltip below button "Enter a Korean word first"
- When disabled due to missing API key: show "Add your AI key in Tools → AI Settings"
- Use conditional rendering of a `<p className="ks-hint">` below the button group, not a `title` attr

### 3. Browse modal — accidental dismiss fix (`src/views/Vocabulary/Browse.jsx`)
- Add explicit close button (×) inside the modal header
- Remove the `onClick` on the inner `ks-modal` div that bubbled to `ks-modal-bg`
- Keep backdrop click to close — just stop propagation from the modal content

### 4. Unsaved changes warning (`src/views/Songs/SongEditor.jsx`, `src/views/Writing/WritingEntry.jsx`)
- Track a `isDirty` boolean: set to true on any field change, false on save
- If `isDirty` and parent calls `onClose`/navigate: show a confirm dialog ("You have unsaved changes. Leave anyway?")
- Use `window.confirm()` — no custom modal needed, YAGNI

### 5. Empty + loading states (`src/views/Tracker/index.jsx`, `src/views/Grammar/GrammarBrowse.jsx`)
- Tracker: if `items` is undefined → show spinner; if `items.length === 0` → show "Import your tracker checklist in Tools"
- GrammarBrowse: while AI explain is loading → show a skeleton placeholder text (3 grey lines) in the expand panel instead of nothing

### 6. Fix hover states on touch (`src/styles/globals.css`)
- Wrap all `:hover` rules that change background/border in `@media (hover: hover) { ... }`
- Exceptions: `:hover` on links and plain text — leave those as-is
- This stops hover highlights from "sticking" after a tap on iPhone

### 7. Sidebar accessibility + style fix (`src/components/Sidebar.jsx`)
- Add `aria-label="Open menu"` / `"Close menu"` to hamburger button (toggle on state)
- Add `aria-label="Toggle dark mode"` to the moon/sun icon button
- Replace `e.currentTarget.style.background = ...` (line 34-35) with a CSS class toggle via state

### 8. Remove hardcoded "Korean" strings
Files: `App.jsx`, `Today.jsx`, `Tools.jsx`, `SessionSetup.jsx`, any other hits from `grep -r '"Korean"' src/`
- Replace display strings like `"Korean word"`, `"Korean text"` with `` `${language} word` `` using the `useLanguage()` context
- Leave internal identifiers like `'ko-KR'` voice codes alone

### 9. aria-labels audit
- Run through all `<button>` elements that contain only an SVG or icon
- Add `aria-label="<action>"` to each
- Priority: Speak button, edit/delete in word rows, sidebar toggle, dark mode, AI generate buttons

### 10. Inline style fix in Sidebar (`src/components/Sidebar.jsx`)
- Replace `e.currentTarget.style.background` with `hoveredItem` state + conditional `className`
- Or just add a proper CSS class with `:hover` that's already in globals.css

---

## Todo

- [x] Progress bar in TypeSession
- [x] AI button disabled reason text in WordForm + BulkPaste
- [x] Fix Browse modal dismiss (stop propagation + close button)
- [x] Unsaved changes warning in SongEditor
- [x] Unsaved changes warning in WritingEntry
- [x] Empty + loading state in Tracker
- [x] Loading skeleton in GrammarBrowse AI explain
- [ ] Wrap hover rules in `@media (hover: hover)` in globals.css
- [x] aria-label on Sidebar hamburger + dark mode buttons
- [ ] Remove hardcoded "Korean" display strings
- [x] aria-label audit on all icon-only buttons
- [ ] Fix inline style mutation in Sidebar

## Success Criteria

- New user can tell why a button is disabled without guessing
- Typing a session always shows position (e.g. "3 / 12")
- Navigating away from an edited song/entry prompts for confirmation
- Tapping cards on iPhone does not leave stuck hover highlights
- All interactive icon buttons have accessible labels
