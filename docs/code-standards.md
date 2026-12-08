# Korean Learning System — Code Standards

## File Organization

### Naming Conventions

**Files:** Use kebab-case for file names. Names should describe purpose at a glance:
- Component files: `useEntries.js`, `WordForm.jsx`, `Sidebar.jsx`
- Utility files: `srs.js`, `parsers.js`, `migrate-legacy.js`
- View files: `Browse.jsx`, `FlashcardsSession.jsx`
- Don't use generic names like `utils.js` without context (use `date-utils.js` instead)

**Functions & Variables:** Use camelCase for all non-exported constants:
```js
const FORMALITY_OPTIONS = [...];        // CONSTANT: SCREAMING_SNAKE_CASE
const formailtyLabel = (v) => {...};    // function/variable: camelCase
export function useEntries() { ... }    // exported: camelCase
```

**React Components:** Use PascalCase:
```jsx
export function MyComponent() { ... }
export const MyOtherComponent = () => ...
```

**Korean-specific naming:** Use English descriptors, not romanized Korean:
- ✓ `hangul` (field in entry object)
- ✗ `hanggeul` or `한글`
- ✓ `formality` (covers casual, polite, formal, honorific)
- ✗ `register` (ambiguous)

---

## File Size Limits

**Target:** No file exceeds 200 lines.

### Reasons
- Easier to test in isolation
- Faster to understand at a glance
- Better git diff visibility
- Simpler mental model for composition

### When to Split

| Lines | Action |
|-------|--------|
| <150 | Optimal; consider extraction only if functionality is distinct |
| 150–200 | Acceptable; plan to split in next refactor if growth continues |
| 200+ | **Must split immediately** |

### Split Strategies

**Leaf Components (Stat, Field, Pill):**
- Extract into `components/ui/{name}.jsx`
- Reusable across views
- Example: `Stat.jsx` — number + label display

**View Components (Vocabulary, Practice):**
- Main view in `views/{name}/index.jsx`
- Sub-views in same folder: `Browse.jsx`, `WordForm.jsx`
- Shared logic in adjacent `hooks/use{name}.js` if needed

**Utilities & Helpers:**
- One concern per file: `srs.js` (SM-2 only), `parsers.js` (bulk/CSV), `utils.js` (uuid/date)
- Extract functions >30 lines into separate helper files
- Example: `date-utils.js` for date operations

**Hooks:**
- One hook per file: `useEntries.js`, `useMeta.js`, `useTimer.js`
- Keep hook logic < 100 lines; move business logic to separate utilities

---

## Imports & Exports

### Module Exports

**Prefer explicit named exports:**
```js
// ✓ Good
export function applySM2(item, quality) { ... }
export const isDue = (e) => ...;
export { applySM2, isDue };

// ✗ Avoid (single default exports for utilities)
export default function applySM2(item, quality) { ... }
```

**Exception: React components may use default export**
```jsx
// ✓ OK for components
export default function Browse() { ... }

// ✓ Also OK (named export)
export function Browse() { ... }
```

### Import Order

1. React/external libraries
2. Internal database/hooks
3. Internal utilities/lib
4. Internal components
5. Styles (if component-scoped)

```jsx
import React, { useState } from 'react';
import { db } from '../db/database';
import { useEntries } from '../hooks/useEntries';
import { applySM2 } from '../lib/srs';
import Stat from '../components/Stat';
import '../styles/browse.css';  // if component-scoped
```

### No Circular Dependencies

- Utilities never import components
- Components may import utilities
- Hooks may import utilities and the database
- Views may import views, components, hooks

---

## React Component Patterns

### Functional Components with Hooks

**Always use function declaration for clarity:**
```jsx
// ✓ Good
export function Browse({ items, onDelete }) {
  const [filter, setFilter] = useState('');
  return <div>...</div>;
}

// ✗ Avoid (arrow syntax less clear)
export const Browse = ({ items, onDelete }) => {
  ...
};
```

### Props Interface (Documentation)

Add a comment block above each component listing expected props:
```jsx
/**
 * Browse — Displays filterable list of vocabulary
 * @param {Entry[]} items - vocabulary entries
 * @param {(id: string) => void} onDelete - delete callback
 * @param {string} filterStatus - 'new' | 'learning' | 'reviewing' | 'mastered'
 */
export function Browse({ items, onDelete, filterStatus }) {
  ...
}
```

### Memoization

Use `useMemo` and `useCallback` when:
- Expensive computation runs on every render
- Derived list (filtered, sorted, mapped) used in child `key` or dependency array
- Callback passed to child component as dependency

```jsx
const filtered = useMemo(
  () => entries.filter(e => e.status === filterStatus),
  [entries, filterStatus]
);

const handleDelete = useCallback((id) => {
  // delete logic
}, [dependencies]);
```

### Hooks Dependencies

Always include all dependencies in dependency arrays:
```jsx
// ✓ Correct
useEffect(() => {
  console.log(id, status);
}, [id, status]);

// ✗ Wrong (missing deps, causes stale closures)
useEffect(() => {
  console.log(id, status);
}, []);
```

---

## Data Mutation Patterns

### Immutable Updates

**Never mutate objects directly:**
```js
// ✗ Wrong
entry.status = 'learning';
entries.push(newEntry);

// ✓ Correct (spread or Object.assign)
const updated = { ...entry, status: 'learning' };
const newEntries = [...entries, newEntry];
const filtered = entries.filter(e => e.id !== toDelete);
```

### Entry Updates in IndexedDB

```js
// ✓ Correct pattern
const updated = applySM2(item, quality);
await db.entries.put(updated);

// ✓ Bulk update
await db.entries.bulkPut(updatedEntries);
```

### State Immutability

```jsx
// ✓ For state objects
setMeta({ ...meta, streak: newStreak });

// ✓ For arrays
setEntries(prev => [...prev, newEntry]);
```

---

## Error Handling

### Try-Catch Blocks

**Always wrap storage operations and file I/O:**
```js
const importCSV = async () => {
  try {
    const parsed = parseCSV(csvText);
    await db.entries.bulkPut(parsed);
    flash(`Imported ${parsed.length}`, 'success');
  } catch (e) {
    console.error('Import failed:', e);
    flash('Import failed: ' + e.message, 'error');
  }
};
```

### Validation

**Check for null/undefined before operations:**
```js
const item = entries.find(e => e.id === id);
if (!item) {
  flash('Word not found', 'error');
  return;
}
const updated = applySM2(item, quality);
```

---

## CSS & Styling

### Class Names

**All classes use `.ks-` prefix (Korean System):**
```css
.ks-root
.ks-sidebar
.ks-main
.ks-card
.ks-btn
.ks-input
.ks-modal
.ks-toast
.ks-kr              /* Korean font family */
.ks-display         /* Display serif font */
```

### Custom Properties (CSS Variables)

Define in `.ks-root` (applies globally):
```css
.ks-root {
  --bg: #f6f6f8;
  --text: #1a1a22;
  --accent: #6b5cf6;
  --green: #16a34a;
  /* ... */
}
```

Use variables consistently:
```css
background: var(--bg);
color: var(--text-2);
border: 1px solid var(--border);
```

### Typography

**Font stacks:**
- Body: `'Plus Jakarta Sans', -apple-system, system-ui, sans-serif`
- Korean: `'Noto Sans KR', 'Plus Jakarta Sans', sans-serif`
- Display: `'Fraunces', serif` (for large numbers, titles)

**Font weights:** 400, 500, 600, 700 (define in font import)

### Responsive Design

**Breakpoints:**
- `@media (max-width: 860px)` — Tablet: sidebar becomes overlay
- `@media (max-width: 640px)` — Mobile: further reductions

```css
.ks-child-edit {
  grid-template-columns: 1fr 1fr auto;
}

@media (max-width: 860px) {
  .ks-child-edit {
    grid-template-columns: 1fr auto;
  }
}
```

---

## Naming Conventions (Continued)

### Entry-Related Terms

| Term | Meaning | Context |
|------|---------|---------|
| `entry` / `entries` | Any vocabulary item (word or child) | Most code |
| `word` | Top-level entry (`type: 'word'`) | When filtering top-level only |
| `child` / `children` | Phrase or sentence (`type: 'child'`) | When working with phrases/sentences |
| `phrase` | Phrase child (`subtype: 'phrase'`) | Specific to phrases |
| `sentence` | Sentence child (`subtype: 'sentence'`) | Specific to sentences |
| `parent_id` | UUID of parent word | Entry object field |

### SRS Terms

| Term | Meaning | Constant? |
|------|---------|-----------|
| `quality` | User response (1, 3, 5) | No (passed to applySM2) |
| `ease_factor` / `srs_ease_factor` | Difficulty multiplier (default 2.5) | Entry field |
| `interval` / `srs_interval_days` | Days until next review | Entry field |
| `reps` / `srs_repetitions` | Total review count | Entry field |
| `status` | 'new', 'learning', 'reviewing', 'mastered' | Entry field |
| `next_due` / `srs_next_due` | ISO timestamp of next review | Entry field |

### UI Terms

| Term | Meaning |
|------|---------|
| `flash()` | Toast notification (success/error) |
| `modal` | Centered dialog overlay |
| `form` | Input fields (for edit/add) |
| `browse` | List view with filters |
| `session` | Practice practice (flashcard/match/test) |

---

## Comments & Documentation

### JSDoc for Functions

```js
/**
 * Apply SM-2 spaced repetition algorithm
 * @param {Entry} item - Entry with SRS fields
 * @param {number} quality - User response: 1 (missed), 3 (hard), 5 (correct)
 * @returns {Entry} Updated entry with new SRS state
 */
function applySM2(item, quality) {
  ...
}
```

### Inline Comments

**Use sparingly; prefer self-documenting code:**
```js
// ✗ Obvious/unnecessary
const status = 'learning'; // Set status to learning

// ✓ Explain WHY, not WHAT
// Status transitions from 'new' → 'learning' after first review
if (item.srs_repetitions === 1) {
  item.status = 'learning';
}
```

### Complex Logic Comments

```js
// SM-2 ease factor adjustment:
// - User performance (quality) affects how difficulty multiplier changes
// - Correct answers (q >= 3) maintain or increase ease factor
// - Incorrect answers (q < 3) decrease ease factor, resetting interval to 1 day
ef = Math.max(1.3, ef + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02)));
```

---

## Testing Guidelines (Planned)

### Unit Test Naming

```js
describe('applySM2', () => {
  it('should increment reps when quality >= 3', () => { ... });
  it('should reset reps to 0 when quality < 3', () => { ... });
  it('should increase interval exponentially after multiple correct reviews', () => { ... });
});
```

### Component Test Naming

```js
describe('<Browse />', () => {
  it('should render all entries', () => { ... });
  it('should filter by status when filter changes', () => { ... });
  it('should call onDelete with correct id when delete clicked', () => { ... });
});
```

### Test File Location

```
src/
├── lib/srs.js
├── lib/__tests__/srs.test.js
├── components/Browse.jsx
├── components/__tests__/Browse.test.jsx
```

---

## Common Gotchas & Prevention

| Gotcha | Prevention |
|--------|-----------|
| Stale closures in useEffect | Always include deps array; lint with ESLint |
| SRS state corruption | Always use `applySM2()` result; never mutate manually |
| CSV import headers mismatch | Validate header order before parsing |
| IndexedDB quota exceeded | Warn user if export grows beyond 10 MB |
| React re-render loops | Memoize derived lists; check dep arrays |
| Unhandled promise rejections | Always `.catch()` storage operations |

---

## Code Review Checklist

Before merging:
- [ ] No file exceeds 200 lines
- [ ] All imports are organized (React, deps, internal)
- [ ] No circular dependencies
- [ ] Entry mutations use immutable patterns
- [ ] Error handling covers storage operations
- [ ] JSDoc on exported functions
- [ ] Component props documented
- [ ] CSS uses `.ks-` prefix and custom properties
- [ ] No TypeScript (plain JS + JSX)
- [ ] Tests pass locally (`npm test`)
- [ ] Build succeeds (`npm run build`)
