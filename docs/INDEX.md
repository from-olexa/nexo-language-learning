# Documentation Index

Complete navigation guide for Korean Learning System documentation.

## Quick Navigation

| Need | Document | Purpose |
|------|----------|---------|
| **Project overview** | [README.md](../README.md) | Start here — 5-minute overview |
| **Feature roadmap** | [project-roadmap.md](project-roadmap.md) | Living roadmap (summary of the master plan) |
| **Active plan** | [../plans/20260601-master/plan.md](../plans/20260601-master/plan.md) | Authoritative master plan + phase docs |
| **Changelog** | [project-changelog.md](project-changelog.md) | Record of significant changes |
| **Technical architecture** | [system-architecture.md](system-architecture.md) | Data model, SRS algorithm, component tree |
| **Code guidelines** | [code-standards.md](code-standards.md) | Naming, style, patterns, quality checklist |
| **Current codebase** | [codebase-summary.md](codebase-summary.md) | File structure, functions, API reference |
| **Product requirements** | [project-overview-pdr.md](project-overview-pdr.md) | Features, goals, success metrics |

---

## Document Details

### [README.md](../README.md) — Project Overview
**Quick reference:** 5 min read
- What the app does and current status
- How to use it (Today, Vocabulary, Practice, Tools)
- Data model quick reference
- Architecture brief
- Links to all detailed docs

**Read this first** to understand what we're building.

---

### [project-overview-pdr.md](project-overview-pdr.md) — Product Overview & PDR
**In-depth reference:** 15 min read
- Product vision
- User goals (5 scenarios)
- Feature inventory (current + planned)
- Functional requirements table
- Non-functional requirements (current vs. post-upgrade)
- Success metrics and KPIs
- Business constraints

**Read this for:** understanding feature scope and success criteria.

---

### [codebase-summary.md](codebase-summary.md) — Current Implementation
**Developer reference:** 20 min read
- Current single-file structure
- Post-Phase-01 target structure
- Component map and dependencies
- Data flow (storage → state → UI)
- Key functions (SRS, parsers, utilities)
- Entry object schema
- CSS architecture
- Testing strategy (planned)

**Read this for:** understanding what exists and what needs to be split.

---

### [code-standards.md](code-standards.md) — Development Standards
**Implementation guide:** 25 min read + reference
- File naming conventions (kebab-case)
- File size limits (200 lines max) with split strategies
- Imports/exports best practices
- React component patterns and memoization
- Data mutation (immutability rules)
- Error handling standards
- CSS conventions (.ks- prefix)
- Korean-specific terminology (hangul, formality, etc.)
- Testing guidelines (Jest, RTL patterns)
- Code review checklist

**Read this during:** Phase 01 implementation; reference frequently.

---

### [system-architecture.md](system-architecture.md) — Technical Architecture
**Deep dive:** 30 min read + reference
- Current single-file architecture diagram
- Target Vite + React + Dexie architecture diagram
- Complete data model with entry schema
- Entry types (word, phrase, sentence) and relationships
- SRS state machine diagram
  - Status transitions (new → learning → reviewing → mastered)
  - SM-2 algorithm flow
  - Ease factor calculation
- Component tree with dependencies
- Storage schemas (current `window.storage`, target IndexedDB)
- State management patterns
- Data flow example (practice session)
- API reference (useEntries, useMeta, SRS functions)
- Performance considerations
- Migration path (window.storage → IndexedDB)

**Read this for:** understanding data flow, SRS mechanics, and target architecture.

---

### [project-roadmap.md](project-roadmap.md) — Living Roadmap
**Project management:** 10 min read + reference
- Status at a glance (shipped surface)
- Completed phases (Foundation, audio, practice modes, grammar, songs, writing, tracker, stats, AI, sync)
- Active phases (04 Review Loop, 05 AI Capture) → link to master plan detail
- Backlog (TOPIK milestones, romanization, lyrics auto-fetch, PWA…)
- Decision log + budget

**Read this for:** current status and what's next. The detailed phase docs live in
`plans/20260601-master/`.

---

## Reading Paths

### Path A: Getting Started (New Developer)
1. **README.md** (5 min) — Understand what the app does
2. **project-overview-pdr.md** (10 min) — Understand features and goals
3. **codebase-summary.md** (15 min) — Understand current structure
4. **code-standards.md** (20 min, skim) — Understand coding rules
5. **system-architecture.md** (20 min, skim) — Understand technical foundation

**Total:** ~70 minutes for solid foundation

### Path B: Implementing an Active Phase
1. **../plans/20260601-master/plan.md** (master index) — 5 min
2. The specific phase doc (e.g. **phase-04-review-loop.md**) — 15 min
3. **code-standards.md** (reference during coding) — as needed
4. **codebase-summary.md** (component map, schema) — as needed

**Total:** ~25 minutes + ongoing reference

### Path C: Planning New Work
1. **project-roadmap.md** (status + backlog) — 10 min
2. **../plans/20260601-master/plan.md** (active + later) — 10 min
3. **system-architecture.md** (relevant sections) — 10 min

**Total:** ~30 minutes + reference

### Path D: Code Review / Maintenance
1. **code-standards.md** (complete, especially checklist) — 25 min
2. **codebase-summary.md** (component map, patterns) — 15 min
3. **system-architecture.md** (API reference, data flow) — 10 min

**Total:** ~50 minutes

---

## Topic Index

### Data Model
- Entry schema: **codebase-summary.md** (Entry Object Structure)
- Relationships: **system-architecture.md** (Data Model section)
- SRS fields: **system-architecture.md** (Entry Object schema)

### SRS Algorithm
- SM-2 details: **system-architecture.md** (SRS State Machine)
- Implementation: **codebase-summary.md** (applySM2 function)
- Status transitions: **system-architecture.md** (Status Transitions diagram)

### Architecture
- Current: **system-architecture.md** (Current Architecture)
- Target: **system-architecture.md** (Target Architecture + Component Tree)
- Database: **system-architecture.md** (Storage schema)

### Components
- Map: **codebase-summary.md** (Component Map)
- Tree: **system-architecture.md** (Component Tree)
- Patterns: **code-standards.md** (React Component Patterns)

### Storage
- Current (window.storage): **codebase-summary.md** (Storage Architecture Current)
- Target (IndexedDB): **system-architecture.md** (Storage IndexedDB Schema)
- Migration: **system-architecture.md** (Migration Path)

### Coding Rules
- Naming: **code-standards.md** (Naming Conventions)
- Files: **code-standards.md** (File Organization, File Size Limits)
- React: **code-standards.md** (React Component Patterns)
- Data: **code-standards.md** (Data Mutation Patterns)
- Error handling: **code-standards.md** (Error Handling)

### Project Planning
- Roadmap: **project-roadmap.md** (main)
- Phases: **project-roadmap.md** (Phase 01–04 sections)
- Success metrics: **project-overview-pdr.md** (Success Metrics) + **project-roadmap.md** (Success Metrics end of project)
- Constraints: **project-overview-pdr.md** (Constraints section)

---

## Cross-References

### SRS Algorithm
- **Defined:** system-architecture.md → SRS State Machine
- **Implemented:** codebase-summary.md → applySM2 function
- **Used in:** Practice modes (FlashcardsSession)
- **Testing:** code-standards.md → Testing Guidelines

### IndexedDB (Dexie v5)
- **Architecture:** system-architecture.md → Storage section
- **Code location:** `src/db/database.js` (schema) · `src/db/migrate-legacy.js` (legacy import)

### Component Map
- **Current:** codebase-summary.md → Component Map (Current)
- **File-size guidance:** code-standards.md → File Size Limits (When to Split)

---

## Frequently Asked Questions

**Q: Where do I find the component tree?**
A: See **system-architecture.md** under "Component Tree" section.

**Q: What's the SM-2 algorithm?**
A: See **system-architecture.md** under "SRS State Machine" section, or **codebase-summary.md** for applySM2 function details.

**Q: How is the project structured?**
A: See **codebase-summary.md** under "File Inventory (Current State)" for the live `src/` tree.

**Q: What's the data model for entries?**
A: See **system-architecture.md** under "Entry Object (Complete Schema)".

**Q: What coding style should I follow?**
A: See **code-standards.md** — it covers naming, file size, imports, React patterns, and immutability.

**Q: How long will Phase 01 take?**
A: See **project-roadmap.md** → "Phase 01: Project Foundation" → Effort estimate.

**Q: What should I read before starting implementation?**
A: Follow "Path B: Phase 01 Implementation" above.

---

## Document Maintenance

**Last Updated:** June 5, 2026
**Format:** Markdown
**Scope:** Korean Learning System (live Vite + React `src/` app; master plan in `plans/20260601-master/`)
**Audience:** Developers, project managers, stakeholders

**How to keep docs in sync:**
1. After code changes, update relevant doc sections
2. After decisions, update project-roadmap.md "Decision Log"
3. After phase completion, update project-roadmap.md phase status
4. Run `npm run lint-docs` (planned) to catch broken links

---

## External References

> The original `plans/260531-1200-korean-system-full-upgrade/` dir is retired; that work shipped.
> Current plan lives in `plans/20260601-master/`.

- **Master Plan:** [`../plans/20260601-master/plan.md`](../plans/20260601-master/plan.md)
- **Phase 04 — Review Loop & SRS Sustainability:** [`../plans/20260601-master/phase-04-review-loop.md`](../plans/20260601-master/phase-04-review-loop.md)
- **Phase 05 — AI-Assisted Capture:** [`../plans/20260601-master/phase-05-ai-capture.md`](../plans/20260601-master/phase-05-ai-capture.md)
- **Source Code:** `src/` (live app); `korean_system.jsx` is a legacy reference snapshot

---

## Tips for Effective Documentation Use

1. **Bookmark frequently-used docs** (system-architecture.md, code-standards.md)
2. **Use browser find (Ctrl+F)** to jump to sections
3. **Cross-reference when confused** (follow links to related sections)
4. **Print phase plans** before implementation starts
5. **Keep this INDEX open** as a reference while reading other docs
6. **Update docs after significant changes** (don't let them drift)

---

## Questions or Suggestions?

Documentation is maintained in `./docs/` and should be kept in sync with code and plans. If you find gaps or inconsistencies, file an issue or PR to update relevant doc files.
