# Phase 09 — Library

Status: **draft.** Open decisions are listed at the end. No implementation has started.

## Problem

Learning materials are scattered: PDFs on the computer, YouTube channels in bookmarks, articles
and course pages in other tabs. Nothing connects them to the vocabulary and grammar in Nexo.

## Goal

A personal library inside Nexo where each learner keeps their own study materials in one place
and can link them to words, grammar patterns, and songs.

## Item types (first version)

| Type | What is stored | Notes |
|---|---|---|
| PDF | The file itself, title, notes, tags | Opened in an in-app viewer or a new tab |
| YouTube channel | Channel URL, name, notes, tags | Stored as a link; optional thumbnail |
| YouTube video | URL, title, notes, tags | Can reuse the existing YouTube embed |
| Web link | URL, title, notes, tags | Opens in a new tab; no page scraping in v1 |
| Note | Plain text | Optional, if it helps keep materials together |

## Functional requirements

- Add an item by upload (PDF), by pasting a URL, or with a form (title, notes, tags).
- Detect the item type from the URL (YouTube channel, YouTube video, other link).
- Browse with search, tag filter, and type filter. Sort by date added or title.
- Edit and delete items. Deleting a PDF also removes the stored file.
- Attach an item to a word, a grammar pattern, or a song (a "Related materials" list).
- Show library items on the Today page when they are linked to words due for review (optional).
- Works on a phone: list view and item detail view fit the narrow layout.

## Data and storage

- New Dexie table `library` (synced like other tables): `id, type, title, url, notes, tags, date_added, file_key, linked_ids`.
- PDF files are **not** stored in IndexedDB. They are uploaded to the server and stored there. Dexie keeps only the metadata.
- The server needs a new route for upload and download of files, scoped to the signed-in user, with a size limit.
- File metadata in PostgreSQL; PDF files on the Railway volume (mounted path set by an environment variable).

## Non-functional requirements

- A single PDF limit to start (for example 20 MB) so Railway storage and memory stay within limits.
- Only the owner can see or download their files.
- No third-party YouTube API key required for v1. Channel and video metadata come from the URL and optional manual input.

## Out of scope for v1

- Sharing a library with other users.
- Automatic channel feeds or new-video notifications.
- Full-text search inside PDFs.
- AI summaries or vocabulary extraction from PDFs (possible in a later phase, using Phase 05 patterns).

## Open decisions

1. **File storage: decided.** PDFs are stored on a Railway volume attached to the Nexo service. Move to an external object store later only if the volume becomes a limit.
2. **PDF size limit.** Suggested 20 MB per file. Confirm.
3. **Viewing PDFs.** Open in a new browser tab, or show inside Nexo with an embedded viewer. Recommendation: new tab in v1.
4. **Linking.** Should library items attach only to words and songs, or also to grammar patterns? Recommendation: all three.
5. **Copyright.** Users upload their own materials for personal use. Confirm that the library is private to each account and is not shared publicly.

## Success criteria

- [ ] Add a PDF, a YouTube channel, and a web link; each shows the right type and icon.
- [ ] A PDF opens from the library after a page reload, on a second device, and after sign-out and sign-in.
- [ ] Another account cannot list or download the PDF (checked with two test accounts).
- [ ] Deleting an item removes its metadata and, for a PDF, its file.
- [ ] Linked items appear on the word, pattern, or song they belong to.
- [ ] The list and detail views work on a phone-width screen.

## Effort

Medium. The metadata part reuses the sync engine. The new part is file upload, storage, and per-user access on the server.

## Related files (expected)

- `server/library.js` (new) — upload, download, delete routes
- `server/db.js` — table or columns for file metadata
- `src/db/database.js` — new `library` table (schema v7) and a sync hook entry in `cloudSync.js`
- `src/hooks/useLibrary.js` (new)
- `src/views/Library/` (new) — list, item form, detail
- `src/components/Sidebar.jsx`, `src/constants.js` — navigation item
- `src/views/Vocabulary/WordForm.jsx`, `src/views/Grammar/GrammarForm.jsx`, `src/views/Songs/SongEditor.jsx` — "Related materials"
