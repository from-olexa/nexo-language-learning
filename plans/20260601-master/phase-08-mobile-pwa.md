---
phase: 08
title: Mobile & PWA Polish
status: backlog
priority: medium
updated: 2026-06-16
depends_on: phase-07-ux-polish
---

## Overview

Make Nexo feel like a native iOS app when installed via "Add to Home Screen." The app is already a PWA with a service worker and standalone manifest — this phase polishes the experience so using it on iPhone is as smooth as a purpose-built app.

**Target**: iPhone (iOS 16.4+). No App Store, no Capacitor, no developer account needed.
**Install method**: Safari → Share → Add to Home Screen → launches fullscreen from home screen.

---

## Why PWA over Capacitor (for now)

| Factor | PWA | Capacitor |
|--------|-----|-----------|
| Install | Share → Add to Home Screen | Need Apple Dev account ($99/yr) + Xcode |
| Update | Instant (deploy to Railway) | New build + TestFlight submission |
| Native APIs | Vibration, notifications, camera (partial) | Full native API access |
| Effort | ~3 days polish | ~2 weeks new pipeline |
| App Store | No | No (TestFlight only) or Yes (submission) |

Verdict: PWA gets 90% of the benefit. Revisit Capacitor if specific native APIs become a blocker (e.g. background audio, offline maps, etc.).

---

## Related Files

| File | Change |
|------|--------|
| `src/styles/globals.css` | Safe area, touch targets, hover guards |
| `src/views/Practice/FlashcardsSession.jsx` | Swipe gesture for grade |
| `src/components/Sidebar.jsx` | Swipe-right to open on mobile |
| `src/views/Practice/MatchSession.jsx` | Touch-friendly tile sizing |
| `vite.config.js` | More icon sizes, manifest fields |
| `public/` | New icon sizes for iOS splash |
| New: `src/components/OfflineBanner.jsx` | Show when navigator.onLine = false |

---

## Implementation Steps

### 1. Safe area insets — iPhone notch + home indicator
In `src/styles/globals.css`:
```css
/* Toast — above home indicator */
.ks-toast-container {
  bottom: calc(1rem + env(safe-area-inset-bottom));
}

/* Sidebar — avoid notch on landscape */
.ks-sidebar {
  padding-top: max(1rem, env(safe-area-inset-top));
  padding-left: max(0px, env(safe-area-inset-left));
}

/* Main content bottom padding */
.ks-main {
  padding-bottom: calc(2rem + env(safe-area-inset-bottom));
}
```

### 2. Touch targets — raise to 44×44px minimum
- Nav items in Sidebar: increase padding from `8px` to `10px 12px`, ensure min-height 44px
- Icon buttons (speak, edit, delete): set `min-width: 44px; min-height: 44px`
- Sidebar toggle button: `width: 44px; height: 44px` (currently 40×40)
- Tracker checkboxes: `min-height: 44px` with `display: flex; align-items: center`
- Grade buttons in FlashcardsSession: already ~48px tall — verify

### 3. Swipe gestures on Flashcards (`src/views/Practice/FlashcardsSession.jsx`)
Add touch swipe detection on the card:
- **Swipe right** → "Knew it" (quality 5) — same as pressing `Enter`
- **Swipe left** → "Missed" (quality 1) — same as pressing `1`
- **Tap card** → Reveal (same as `Space`)
- Implementation: track `touchstart`/`touchend` X delta; if |deltaX| > 60px and |deltaY| < 40px → treat as swipe
- Show a brief visual hint (card tilts slightly in swipe direction) using CSS `transform: rotate(Xdeg)` during drag
- Do NOT use a library — native touch events are sufficient here

### 4. Swipe-right to open Sidebar on mobile (`src/components/Sidebar.jsx`)
- Add a `touchstart`/`touchend` listener on `document` (mobile only, checked via `window.innerWidth`)
- If drag starts from left edge (touchstart.clientX < 20px) and deltaX > 60px → `setSidebarOpen(true)`
- Only active when sidebar is closed

### 5. Offline banner (`src/components/OfflineBanner.jsx`)
- Listen to `window.addEventListener('online'/'offline')`
- When offline: show a slim banner at top ("You're offline — your data is saved locally")
- When back online: banner auto-hides after 2 seconds with a "Back online" message
- All data (Dexie/IndexedDB) works offline already — just need to communicate this to the user

### 6. Offline fallback page
In `vite.config.js` add to workboxOptions:
```js
workboxOptions: {
  navigateFallback: '/index.html',
  navigateFallbackDenylist: [/^\/api\//],
}
```
The current config has no fallback — if the SW cache misses any route, browser shows its own error page. This makes it serve `index.html` instead (the app handles 404 internally).

### 7. Expand PWA icon set (`public/` + `vite.config.js`)
Current: only 192×192 and 512×512.
Add:
- `icon-96.png` — low-res Android / older devices
- `icon-384.png` — tablet shortcuts
- `icon-1024.png` — iOS splash screen (generated from existing 512 by upscaling — acceptable)

Update `vite.config.js` icons array to include all 4 sizes.

### 8. Manifest fields
Add to the manifest in `vite.config.js`:
```js
categories: ['education', 'utilities'],
description: 'Spaced repetition vocabulary & language learning system',
screenshots: [] // can add later if we have actual screenshots
```

### 9. Haptic feedback on grade (`src/views/Practice/FlashcardsSession.jsx`, `MatchSession.jsx`)
- On correct answer / "Knew it": `navigator.vibrate?.(30)` — short tap
- On miss / wrong match: `navigator.vibrate?.([50, 30, 50])` — double pulse
- Wrap in `if (navigator.vibrate)` — silently no-ops on desktop
- Note: iOS Safari supports vibration only in standalone PWA mode (installed), not in browser tab

---

## Todo

- [ ] Safe area insets (toast, sidebar, main padding)
- [ ] Touch targets raised to 44×44px minimum
- [ ] Swipe left/right on flashcards
- [ ] Swipe-right from left edge to open sidebar
- [ ] Offline banner component
- [ ] Offline fallback (navigateFallback in workbox config)
- [ ] New icon sizes (96, 384, 1024) in public/ and vite.config.js
- [ ] Manifest categories + description
- [ ] Haptic feedback on flashcard grade and match result

## Success Criteria

- Toast is visible above iPhone home indicator
- Flashcards can be graded with swipe gestures (no keyboard needed)
- App works fully offline after first load — shows banner explaining this
- App icon looks sharp on all iPhone home screen sizes
- Touch targets never require precise tapping
- Sidebar opens with a left-edge swipe
