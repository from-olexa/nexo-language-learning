import { useCallback, useSyncExternalStore } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/database';
import { uuid, nowISO } from '../lib/utils';
import { getBooksDownloading, onBooksDownloading } from '../lib/cloudSync';

// Books are the user's private copy, synced with their account (cloudSync); answers are saved per exercise.
// `rev` changes on every write, so other devices know to download the book again.
export function useBooks() {
  const books = useLiveQuery(() => db.books.toArray(), []);
  const downloading = useSyncExternalStore(onBooksDownloading, getBooksDownloading);

  // Reads a .nexobook.json file chosen by the user. Throws with a readable message when it is not one.
  const importBook = useCallback(async (file) => {
    let book;
    try { book = JSON.parse(await file.text()); } catch { throw new Error('This file is not a Nexo book.'); }
    if (book?.format !== 'nexo-book' || !book.id || !Array.isArray(book.units)) throw new Error('This file is not a Nexo book.');
    // A new copy of the same book keeps the AI book test made for the old one.
    const prev = await db.books.get(book.id);
    await db.books.put({ ...book, ...(prev?.aiTest && !book.aiTest ? { aiTest: prev.aiTest } : {}), imported_at: new Date().toISOString(), rev: uuid() });
    return book;
  }, []);

  // Saves a new AI book test in place of the old one, and drops the answers given to the old one.
  const saveAiTest = useCallback(async (bookId, test) => {
    await db.transaction('rw', db.books, db.bookProgress, async () => {
      const prev = await db.books.get(bookId);
      const oldIds = new Set((prev?.aiTest?.exercises || []).map(e => e.id));
      if (oldIds.size) await db.bookProgress.where('bookId').equals(bookId).filter(r => oldIds.has(r.exerciseId)).delete();
      await db.books.update(bookId, { aiTest: test, rev: uuid() });
    });
  }, []);

  const deleteBook = useCallback(async (id) => {
    await db.transaction('rw', db.books, db.bookProgress, async () => {
      await db.books.delete(id);
      await db.bookProgress.where('bookId').equals(id).delete();
    });
  }, []);

  // Exercises finished per book (every blank right), for the progress bar on the shelf.
  const doneByBook = useLiveQuery(async () => {
    const out = {};
    await db.bookProgress.each(r => { if (r.score?.total && r.score.right === r.score.total) out[r.bookId] = (out[r.bookId] || 0) + 1; });
    return out;
  }, []) || {};

  return { books, importBook, deleteBook, doneByBook, saveAiTest, downloading };
}

export function useBookProgress(bookId) {
  const rows = useLiveQuery(() => db.bookProgress.where('bookId').equals(bookId).toArray(), [bookId]);
  const progress = Object.fromEntries((rows || []).map(r => [r.exerciseId, r]));

  const saveExercise = useCallback(async (exerciseId, patch) => {
    const id = `${bookId}/${exerciseId}`;
    const prev = await db.bookProgress.get(id);
    await db.bookProgress.put({ answers: {}, ...prev, ...patch, id, bookId, exerciseId, updated_at: new Date().toISOString() });
  }, [bookId]);

  // Clears the answers but keeps the record of mistakes (stats, for the unit's mistakes summary) and the AI translations.
  const resetExercise = useCallback(async (exerciseId) => {
    const id = `${bookId}/${exerciseId}`;
    const prev = await db.bookProgress.get(id);
    if (!prev?.stats && !prev?.translations) return db.bookProgress.delete(id);
    await db.bookProgress.put({ id, bookId, exerciseId, answers: {}, results: {}, score: null, stats: prev.stats, translations: prev.translations, updated_at: new Date().toISOString() });
  }, [bookId]);

  return { progress: rows ? progress : undefined, saveExercise, resetExercise };
}

// What a link in the Library points to, from its address: a YouTube video or channel, a PDF, or a website.
export function linkKind(url) {
  let u;
  try { u = new URL(url); } catch { return 'link'; }
  const host = u.hostname.replace(/^www\.|^m\./, '');
  if (host === 'youtu.be' || host.endsWith('youtube.com')) {
    return /^\/(@|channel\/|c\/|user\/)/.test(u.pathname) ? 'channel' : 'youtube';
  }
  if (/\.pdf$/i.test(u.pathname)) return 'pdf';
  return 'link';
}

// The learner's own links (synced with the account, unlike books).
export function useLibraryItems() {
  const items = useLiveQuery(() => db.libraryItems.orderBy('date_added').reverse().toArray(), []);
  const saveItem = useCallback(async (item) => {
    const row = { id: item.id || uuid(), date_added: item.date_added || nowISO(), title: '', url: '', notes: '', ...item };
    row.kind = linkKind(row.url);
    await db.libraryItems.put(row);
    return row;
  }, []);
  const deleteItem = useCallback((id) => db.libraryItems.delete(id), []);
  return { items, saveItem, deleteItem };
}
