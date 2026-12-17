import { db } from '../db/database';
import { apiFetch } from './api';

// Local Dexie tables that are mirrored to the account.
// Textbooks (`books`) are the user's private copy, kept in their account so every device has them.
export const SYNC_STORES = ['entries', 'grammarPatterns', 'songs', 'writingLog', 'trackerItems', 'libraryItems', 'meta', 'bookProgress', 'books'];

// Meta keys that stay on this device only (bookkeeping). Never sent to the server.
// _books_uploaded / _ai_uploaded: books and answers, and the AI key and provider, that lived only in this
// browser before they synced have been sent once. The AI key syncs since Dec 2026 (the user's choice), so a
// browser that clears its data does not lose it.
const LOCAL_ONLY_META = new Set(['_synced_user', '_books_uploaded', '_ai_uploaded']);
const AI_META = ['ai_api_key', 'ai_provider'];
const BATCH_SIZE = 200;
const RETRY_MS = 15000;

let enabled = false;     // true only while a user session is active
let suppressed = false;  // true while server data is being written into Dexie
let pending = [];        // ops collected by hooks, not yet written to the outbox table
let persistScheduled = false;
let flushTimer = null;
let flushChain = Promise.resolve();
let onlineBound = false;
const incoming = new Set(); // `${store}:${id}` rows being written from the server right now (not sent back)

// Books downloading in the background after sync starts, for "Downloading your textbooks…".
let booksDownloading = 0;
const downloadListeners = new Set();
export const getBooksDownloading = () => booksDownloading;
export function onBooksDownloading(fn) { downloadListeners.add(fn); return () => downloadListeners.delete(fn); }
function setBooksDownloading(n) { booksDownloading = n; downloadListeners.forEach(fn => fn()); }

function enqueue(store, id, op) {
  if (!enabled || suppressed || incoming.has(`${store}:${id}`)) return;
  if (store === 'meta' && LOCAL_ONLY_META.has(id)) return;
  pending.push({ store, id, op });
  schedulePersist();
}

// Hooks collect ops synchronously; they are written to the outbox table right after,
// so the write is never part of the caller's transaction (which may not include the outbox table).
async function persistPending() {
  const batch = pending.splice(0);
  if (batch.length) await db.outbox.bulkAdd(batch);
}

function schedulePersist() {
  if (persistScheduled) return;
  persistScheduled = true;
  setTimeout(() => {
    persistScheduled = false;
    persistPending().then(() => scheduleFlush(), () => scheduleFlush(RETRY_MS));
  }, 0);
}

function scheduleFlush(delay = 1000) {
  clearTimeout(flushTimer);
  flushTimer = setTimeout(() => flushOutbox().catch(() => scheduleFlush(RETRY_MS)), delay);
}

// Record every write to a synced table. Covers put/add/update/delete and bulk operations.
for (const store of SYNC_STORES) {
  const table = db[store];
  table.hook('creating', (pk) => enqueue(store, String(pk), 'upsert'));
  table.hook('updating', (_mods, pk) => enqueue(store, String(pk), 'upsert'));
  table.hook('deleting', (pk) => enqueue(store, String(pk), 'delete'));
}

// Explicit "clear whole store" (used where the app calls table.clear()).
export function cloudClear(store) {
  enqueue(store, null, 'clear');
  schedulePersist();
}

// Sends pending changes in order. Upserts send the current local row, so a row that was
// changed several times (or deleted) is sent in its latest state.
export function flushOutbox() {
  if (!enabled) return Promise.resolve();
  // A failed flush must not block the chain: the next flush starts fresh.
  flushChain = flushChain.catch(() => {}).then(async () => {
    await persistPending();
    await doFlush();
  });
  return flushChain;
}

async function doFlush() {
  for (;;) {
    const rows = await db.outbox.orderBy('seq').limit(BATCH_SIZE).toArray();
    if (!rows.length) return;

    const ops = [];
    const sent = [];
    for (const row of rows) {
      if (row.op === 'upsert') {
        const data = await db[row.store].get(row.id);
        // A book is several MB: it goes in a request of its own.
        if (row.store === 'books' && data !== undefined) {
          if (ops.length) break;
          sent.push(row);
          ops.push({ store: row.store, op: 'upsert', id: row.id, data });
          break;
        }
        sent.push(row);
        if (data === undefined) continue; // deleted locally; its delete op comes later in the outbox
        ops.push({ store: row.store, op: 'upsert', id: row.id, data });
      } else if (row.op === 'delete') {
        sent.push(row);
        ops.push({ store: row.store, op: 'delete', id: row.id });
      } else if (row.op === 'clear') {
        sent.push(row);
        ops.push({ store: row.store, op: 'clear' });
      } else sent.push(row);
    }

    if (ops.length) await apiFetch('/data/batch', { method: 'POST', body: { ops } });
    await db.outbox.bulkDelete(sent.map(r => r.seq));
  }
}

// Replaces local synced data with the account's data. Local-only meta keys are kept.
// Books come as a list ({ id, rev }): books gone from the account are removed here, and new or
// changed ones are downloaded afterwards, in the background, so the app opens without waiting for them.
export async function pullFromServer() {
  const { stores, books } = await apiFetch('/data');
  const plain = SYNC_STORES.filter(s => s !== 'books');
  suppressed = true;
  try {
    await db.transaction('rw', SYNC_STORES.map(s => db[s]), async () => {
      const keep = await db.meta.bulkGet([...LOCAL_ONLY_META]);
      for (const store of plain) await db[store].clear();
      // A server from before a store existed sends no list for it.
      for (const store of plain) await db[store].bulkPut(stores[store] || []);
      await db.meta.bulkPut(keep.filter(Boolean));
      if (books) {
        const ids = new Set(books.map(b => b.id));
        await db.books.filter(b => !ids.has(b.id)).delete();
      }
    });
  } finally {
    suppressed = false;
  }
  if (books) downloadBooks(books).catch(err => console.warn('[sync] downloading books failed:', err.message));
}

async function downloadBooks(list) {
  const local = new Map((await db.books.toArray()).map(b => [b.id, b.rev ?? null]));
  const todo = list.filter(b => !local.has(b.id) || local.get(b.id) !== (b.rev ?? null));
  setBooksDownloading(todo.length);
  try {
    for (const { id } of todo) {
      const { book } = await apiFetch(`/data/books/${encodeURIComponent(id)}`);
      incoming.add(`books:${id}`);
      try { await db.books.put(book); } finally { incoming.delete(`books:${id}`); }
      setBooksDownloading(booksDownloading - 1);
    }
  } finally {
    setBooksDownloading(0);
  }
}

async function clearLocalSynced() {
  const unsent = await db.outbox.count();
  if (unsent > 0) throw new Error('Some changes are not synced yet. Check your connection and try again.');
  suppressed = true;
  try {
    await db.transaction('rw', [...SYNC_STORES.map(s => db[s]), db.outbox], async () => {
      const keep = await db.meta.bulkGet([...LOCAL_ONLY_META]);
      for (const store of SYNC_STORES) await db[store].clear();
      await db.outbox.clear();
      await db.meta.bulkPut(keep.filter(Boolean));
    });
  } finally {
    suppressed = false;
  }
}

// Called after login. Decides how local data and account data relate:
// - first login in this browser: local data is uploaded and merged with the account
// - same account as before: outbox is sent, then the account data is pulled
// - different account: local copy is discarded (it was already sent under the previous account)
export async function startSync(userId) {
  enabled = true;
  const prev = (await db.meta.get('_synced_user'))?.value;

  const booksUploaded = (await db.meta.get('_books_uploaded'))?.value;
  const aiUploaded = (await db.meta.get('_ai_uploaded'))?.value;
  if (!prev) {
    await enqueueAllLocal();
  } else if (prev !== userId) {
    await clearLocalSynced();
  } else if (!booksUploaded) {
    // Books and answers saved before they synced are only in this browser: send them once,
    // so the pull below does not drop them.
    await enqueueAllLocal(['books', 'bookProgress']);
  }
  if (prev === userId && !aiUploaded) {
    // An AI key saved before keys synced: send it, unless the account already has one (set on another device).
    const { stores } = await apiFetch('/data').catch(() => ({ stores: null }));
    const inAccount = new Set((stores?.meta || []).map(m => m.key));
    const local = stores ? (await db.meta.bulkGet(AI_META)).filter(m => m?.value && !inAccount.has(m.key)) : [];
    if (local.length) await db.outbox.bulkAdd(local.map(m => ({ store: 'meta', id: m.key, op: 'upsert' })));
  }

  try {
    await flushOutbox();
    await db.meta.bulkPut([{ key: '_books_uploaded', value: true }, { key: '_ai_uploaded', value: true }]);
    await pullFromServer();
    await db.meta.put({ key: '_synced_user', value: userId });
  } catch (err) {
    // Offline or server unavailable: keep working on local data; the outbox retries later.
    console.warn('[sync] starting sync failed, using local data:', err.message);
    scheduleFlush(RETRY_MS);
  }
  if (!onlineBound) {
    onlineBound = true;
    window.addEventListener('online', () => flushOutbox().catch(() => scheduleFlush(RETRY_MS)));
  }
}

// First login in this browser: every local row is queued for upload (merged with the account).
async function enqueueAllLocal(stores = SYNC_STORES) {
  const ops = [];
  for (const store of stores) {
    const key = store === 'meta' ? 'key' : 'id';
    const rows = await db[store].toArray();
    for (const row of rows) {
      if (store === 'meta' && LOCAL_ONLY_META.has(row.key)) continue;
      ops.push({ store, id: String(row[key]), op: 'upsert' });
    }
  }
  if (ops.length) await db.outbox.bulkAdd(ops);
}

// Sends everything still waiting, then clears local synced data. Used on logout.
export async function stopSync() {
  await flushOutbox();
  await clearLocalSynced();
  enabled = false;
  clearTimeout(flushTimer);
}
