---
phase: 06
title: Critical Bug Fixes
status: done
priority: high
updated: 2026-06-16
---

## Overview

Fix all crashes, logic errors, and memory leaks found in the June 2026 audit before any UX or mobile work begins. These are the issues that can silently corrupt SRS scores or crash the app entirely.

## Related Files

| File | Issue |
|------|-------|
| `src/App.jsx` | No error boundary — any crash shows blank white screen |
| `src/hooks/useMeta.js` | JSON.parse with no try/catch — corrupted DB row crashes hook |
| `src/views/Practice/MatchSession.jsx` | Double-miss on one wrong answer; timer never cleared on unmount |
| `src/views/Practice/FlashcardsSession.jsx` | Stale closure in keyboard handler — can grade wrong card |
| `src/constants.js` | FORMALITY_SHORT() always returns full label (broken logic) |
| `src/lib/ai.js` | No timeout on fetch calls — hangs forever on slow/no connection |
| `src/views/Songs/SongEditor.jsx` | lyricNumToIndex() off-by-one when user enters number > line count |

---

## Implementation Steps

### 1. Global Error Boundary (`src/components/ErrorBoundary.jsx`)
Create a class component error boundary and wrap `<App />` in `src/main.jsx`.
- Shows a friendly "Something went wrong" card with a Reload button
- Logs error to console for debugging
- Does NOT wipe data — just catches the render crash

### 2. useMeta.js — JSON.parse safety (`src/hooks/useMeta.js`)
Wrap all `JSON.parse()` calls (lines 9, 24) in try/catch.
- On parse failure: return `null` / empty default, log warning
- Do NOT throw — a bad meta row should degrade gracefully, not crash

### 3. MatchSession — double-miss + timer leak (`src/views/Practice/MatchSession.jsx`)
- Line 65: Guard `onMiss()` calls — only call once per wrong pair, not twice
- Line 32: Return cleanup from the `useEffect` that starts the interval: `return () => clearInterval(timerId)`

### 4. FlashcardsSession — stale keyboard handler (`src/views/Practice/FlashcardsSession.jsx`)
- Line 47: Fix the dependency array to include `current`, `idx`, `revealed`, and `queue`
- Remove the `// eslint-disable` comment — fix the deps properly instead of suppressing

### 5. constants.js — FORMALITY_SHORT fix (`src/constants.js`)
- FORMALITY_SHORT() splits on ' — ' but FORMALITY_LABEL values use ' — ' (em dash).
- Either fix the split string to match, or delete the helper and inline the label directly.

### 6. ai.js — fetch timeout (`src/lib/ai.js`)
- Wrap each fetch with `Promise.race([fetch(...), timeout(15000)])`
- Extract a `fetchWithTimeout(url, opts, ms = 15000)` helper at top of file
- On timeout: throw a clear `Error('AI request timed out')` that callers already display

### 7. SongEditor — lyricNumToIndex bounds (`src/views/Songs/SongEditor.jsx`)
- Line 147-152: Clamp returned index to `[0, lyricLineCount - 1]`
- Add guard: if `lyricLineCount === 0`, return 0

---

## Todo

- [x] Create `src/components/ErrorBoundary.jsx`
- [x] Wrap app in ErrorBoundary in `src/main.jsx`
- [x] Fix JSON.parse in `useMeta.js`
- [x] Fix double-miss in `MatchSession.jsx`
- [x] Fix timer cleanup in `MatchSession.jsx`
- [x] Fix keyboard handler deps in `FlashcardsSession.jsx`
- [x] Fix FORMALITY_SHORT in `constants.js`
- [x] Add fetch timeout in `ai.js`
- [x] Fix lyricNumToIndex bounds in `SongEditor.jsx`

## Success Criteria

- No blank white screen when any component throws
- Corrupted meta row logs a warning but app continues
- Match session scores exactly one miss per wrong pair
- Flashcard keyboard shortcuts always operate on the visible card
- AI requests fail with a message after 15 seconds, not silence
