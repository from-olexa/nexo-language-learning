import Dexie from 'dexie';

export const db = new Dexie('KoreanLearningSystem');

db.version(1).stores({
  entries: 'id, type, subtype, parent_id, status, srs_next_due, date_added',
  meta: 'key',
});

db.version(2).stores({
  entries: 'id, type, subtype, parent_id, status, srs_next_due, date_added',
  grammarPatterns: 'id, level, type, status, srs_next_due, date_added',
  meta: 'key',
});

db.version(3).stores({
  entries: 'id, type, subtype, parent_id, status, srs_next_due, date_added',
  grammarPatterns: 'id, level, type, status, srs_next_due, date_added',
  songs: 'id, title, artist, date_added',
  meta: 'key',
});

db.version(4).stores({
  entries: 'id, type, subtype, parent_id, status, srs_next_due, date_added',
  grammarPatterns: 'id, level, type, status, srs_next_due, date_added',
  songs: 'id, title, artist, date_added',
  writingLog: 'id, date_added',
  meta: 'key',
});

db.version(5).stores({
  entries: 'id, type, subtype, parent_id, status, srs_next_due, date_added',
  grammarPatterns: 'id, level, type, status, srs_next_due, date_added',
  songs: 'id, title, artist, date_added',
  writingLog: 'id, date_added',
  trackerItems: 'id, level, category, order',
  meta: 'key',
});

// Changes waiting to be sent to the server (see src/lib/cloudSync.js).
db.version(6).stores({
  entries: 'id, type, subtype, parent_id, status, srs_next_due, date_added',
  grammarPatterns: 'id, level, type, status, srs_next_due, date_added',
  songs: 'id, title, artist, date_added',
  writingLog: 'id, date_added',
  trackerItems: 'id, level, category, order',
  meta: 'key',
  outbox: '++seq, store',
});

// Imported textbooks and the answers typed into their exercises. Local only: book content is
// copyrighted, so it is never sent to the server (cloudSync only watches the stores it lists).
db.version(7).stores({
  entries: 'id, type, subtype, parent_id, status, srs_next_due, date_added',
  grammarPatterns: 'id, level, type, status, srs_next_due, date_added',
  songs: 'id, title, artist, date_added',
  writingLog: 'id, date_added',
  trackerItems: 'id, level, category, order',
  meta: 'key',
  outbox: '++seq, store',
  books: 'id',
  bookProgress: 'id, bookId',
});

// Links in the Library (websites, YouTube videos and channels, PDF links). Unlike books these are
// the learner's own notes, so they sync with the account (cloudSync SYNC_STORES).
db.version(8).stores({
  entries: 'id, type, subtype, parent_id, status, srs_next_due, date_added',
  grammarPatterns: 'id, level, type, status, srs_next_due, date_added',
  songs: 'id, title, artist, date_added',
  writingLog: 'id, date_added',
  trackerItems: 'id, level, category, order',
  libraryItems: 'id, date_added',
  meta: 'key',
  outbox: '++seq, store',
  books: 'id',
  bookProgress: 'id, bookId',
});
