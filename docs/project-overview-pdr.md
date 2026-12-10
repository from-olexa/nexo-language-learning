# Korean Learning System — Project Overview & PDR

## Product Overview

The Korean Learning System is a browser-based vocabulary learning platform built around spaced repetition scheduling (SM-2 algorithm). It enables learners to:

1. **Build vocabulary** — Add words with context (phrases, sentences, notes)
2. **Organize by formality** — Track casual, polite, formal, and honorific registers
3. **Practice intelligently** — Multiple modes (flashcards, matching, quizzes)
4. **Track progress** — Daily streaks, status breakdown, SRS intervals

**Target Users:** Korean language learners (TOPIK prep, conversation fluency, study enhancement)

**Current State:** Shipped Vite + React app (modular `src/` tree) on IndexedDB (Dexie v6), with Google sign-in and per-account sync through an Express + PostgreSQL server on Railway. Vocabulary, Grammar, 7 practice modes, Songs, Writing log, Tracker, Stats, and opt-in AI assistance are all live. (`korean_system.jsx` is a legacy reference snapshot only.)

---

## Feature Inventory

### Current Features (MVP)

#### Vocabulary Management
- Add individual words with hangul, meaning, part of speech, optional formality/notes
- Attach phrase and sentence children to each word
- Edit and delete entries at any time
- Browse words with live filtering (status, tags, formality, part of speech)
- Search by hangul or meaning (client-side grep)

#### Practice Modes
- **Flashcard SRS:** Shows hangul, reveals meaning, grade yourself (1/3/5), SM-2 updates interval
- **Free Review:** Same interface, no SRS state changes (read-only practice)
- **Matching Game:** Timed pair-matching with 6 pairs/round, score-based
- **Test:** Multiple-choice + type-answer + true-false questions, auto-graded

#### SRS Scheduling
- SM-2 algorithm: quality → ease factor → next interval
- Status tracking: new → learning → reviewing → mastered
- Daily due count displayed in sidebar and Today page
- Filter by SRS status in practice sessions

#### Data Management
- Bulk import via indented text or CSV format
- CSV export (all fields)
- Streak computation (consecutive days with ≥1 review)
- One-time legacy migration from older format

#### UI/UX
- Two-column layout (sidebar + main)
- Dark-aware color system (CSS custom properties)
- Responsive design (mobile-friendly sidebar toggle)
- Toast notifications for all actions
- Modal editing and bulk import preview

### Planned Features (Roadmap Phases 2–4)

#### Phase 02: Audio + Sentence Context
- Web Speech API pronunciation on every card
- Sentence visibility during review (post-reveal)
- Optional manual voice selection

#### Phase 03: New Practice Modes
- **Formality Drill:** Choose correct honorific level
- **Fill-in-Sentence:** Complete sentence with blank
- **Conjugation Drill:** Conjugate verbs in context

#### Phase 04: Grammar Module
- Grammar patterns as independent SRS entities
- Pattern browser with examples
- Grammar-specific practice session

---

## Success Metrics

| Metric | Current Target | Post-Upgrade Target |
|--------|----------------|-------------------|
| **Core Features Functional** | 100% | 100% |
| **Data Persistence** | window.storage API | IndexedDB (browser-native) |
| **Load Time** | <1s (single file) | <500ms (lazy-loaded components) |
| **Code Maintainability** | Single 2.6k file | Modular 50+ files |
| **Browser Support** | ES6 modern | All modern browsers |
| **Deployment** | Manual embedding | Railway (push-to-deploy from GitHub) |
| **Test Coverage** | 0% | ≥60% (unit + integration) |
| **Accessibility (a11y)** | Basic (ARIA labels) | WCAG 2.1 AA compliant |

---

## Functional Requirements (Current)

| Requirement | Status | Notes |
|-------------|--------|-------|
| Add word with hangul + meaning + POS | ✓ Implemented | Phrases/sentences optional |
| Edit word fields and children | ✓ Implemented | Modal form, live validation |
| Delete word (soft or hard) | ✓ Implemented | Hard delete only; no trash |
| Browse words with live filters | ✓ Implemented | Status, tags, formality, POS |
| SRS flashcard review | ✓ Implemented | SM-2: quality 1/3/5 |
| Free review mode | ✓ Implemented | Same UI, no state changes |
| Matching game session | ✓ Implemented | 6 pairs, timed, scored |
| Test quiz session | ✓ Implemented | MC + type + T/F, graded |
| Bulk import (indented/CSV) | ✓ Implemented | Live preview, error handling |
| CSV export | ✓ Implemented | All fields, headers |
| Streak computation | ✓ Implemented | Consecutive days with reviews |
| Status dashboard (Today) | ✓ Implemented | Summary, due count, preview |

---

## Non-Functional Requirements (Current → Post-Upgrade)

| Requirement | Current | Post-Upgrade |
|-------------|---------|-------------|
| **Language** | React JSX | React 18 (no TypeScript) |
| **Build Tool** | None (embedded) | Vite |
| **Database** | window.storage (host) | Dexie.js (IndexedDB) |
| **Styling** | CSS string in JS | Separate CSS files |
| **File Size (gzipped)** | ~45 KB | ~25 KB (lazy-loaded) |
| **Bundle Size** | N/A | <200 KB (all deps) |
| **State Management** | useState + effects | Dexie hooks + hooks |
| **Testing** | Manual | Jest + React Testing Library |
| **Deployment** | Custom embedding | Railway |
| **Accessibility** | Basic | WCAG 2.1 AA |
| **Performance (LCP)** | <1s | <500ms |

---

## Non-Functional Requirements (Planned Phases)

#### Phase 02 Audio
- Web Speech API integration
- Voice selection dropdown (en-US, ko-KR, ja-JP)
- Configurable speed (0.8–1.5x)
- Graceful fallback if API unavailable

#### Phase 03 New Modes
- Formality drill: 4-choice MCQ
- Fill-in: reveal blanks, accept fuzzy Korean matching
- Conjugation: dropdown selectors for tense/aspect

#### Phase 04 Grammar
- Separate `grammar` IndexedDB store (pattern → examples → SRS)
- Grammar browser: search, filter by level, edit
- Grammar session: SM-2 on patterns, not entries

---

## User Goals

### Goal 1: Build Passive Vocabulary
- **Action:** Add words daily, let SRS remind me
- **Success:** Recognize word meaning without thinking
- **Metric:** Word reaches "mastered" status

### Goal 2: Learn Formality & Context
- **Action:** Practice same word in different registers
- **Success:** Know when to use 반말 vs. 존댓말 vs. 경어
- **Metric:** Formality drill accuracy ≥80%

### Goal 3: Understand Sentences
- **Action:** See phrase/sentence examples during review
- **Success:** Understand word in real context
- **Metric:** Sentence context visible in all modes

### Goal 4: Rapid Entry from Textbooks
- **Action:** Copy-paste chapter vocab with indents
- **Success:** No manual entry for 50+ words
- **Metric:** Bulk import with 1-click save

### Goal 5: Maintain Consistency
- **Action:** Review every day, accumulate streak
- **Success:** Automatic reminders and motivation
- **Metric:** 30+ day streak maintained

---

## Constraints

### Technical Constraints
- **Low Cost:** Web Speech API and Google sign-in are free; hosting uses a Railway plan (trial first); AI is optional and billed to the user
- **Browser-Only:** No backend server required
- **No TypeScript:** Plain JavaScript + JSX
- **One-File Source:** `korean_system.jsx` is canonical; phases split it

### Business Constraints
- **Hosting:** Railway. Free trial credit first, then a paid plan
- **Open Source-Ready:** Code must be shareable (GitHub)
- **Accounts:** Google sign-in only. Access is limited to Test users while the OAuth app is in Testing mode

### User Constraints
- **Browser Required:** Web-only, no native app
- **Modern Browser:** ES6 support minimum
- **Storage Limit:** IndexedDB quota ≈50 MB per domain

---

## Success Criteria

### Launch (Phase 01)
- All current features work in Vite app
- Data persists via IndexedDB
- Builds and deploys to Railway without errors
- CSV export/import fully compatible

### Phase 02 Completion
- Audio plays on every card (Web Speech API)
- Sentences visible post-reveal in flashcards
- Zero audio API failures in browser console

### Phase 03 Completion
- Formality drill: 3-minute session, ≥4 correct/5
- Fill-in-sentence: reveals blanks, accepts fuzzy matches
- Conjugation: 5+ conjugations tested

### Phase 04 Completion
- Grammar browser: search ≥100 patterns
- Grammar session: 10-minute review, SM-2 tracking
- Patterns link to example entries

### Overall Project Success
- ≥3 language learners beta test and confirm usefulness
- Code is mergeable to GitHub with full CI/CD
- Documentation explains every component and API
- No security vulnerabilities (OWASP check)
