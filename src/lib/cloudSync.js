import { db } from '../db/database';
import { apiFetch } from './api';

// Local Dexie tables that are mirrored to the account.
export const SYNC_STORES = ['entries', 'grammarPatterns', 'songs', 'writingLog', 'trackerItems', 'meta'];

// Meta keys that stay on this device only (API keys, bookkeeping). Never sent to the server.
const LOCAL_ONLY_META = new Set(['ai_api_key', 'ai_provider', '_synced_user']);
const BATCH_SIZE = 200;
const RETRY_MS = 15000;

let enabled = false;     // true only while a user session is active
let suppressed = false;  // true while server data is being written into Dexie
let pending = [];        // ops collected by hooks, not yet written to the outbox table
let persistScheduled = false;
let flushTimer = null;
let flushChain = Promise.resolve();
let onlineBound = false;

function enqueue(store, id, op) {
  if (!enabled || suppressed) return;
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
    for (const row of rows) {
      if (row.op === 'upsert') {
        const data = await db[row.store].get(row.id);
        if (data === undefined) continue; // deleted locally; its delete op comes later in the outbox
        ops.push({ store: row.store, op: 'upsert', id: row.id, data });
      } else if (row.op === 'delete') {
        ops.push({ store: row.store, op: 'delete', id: row.id });
      } else if (row.op === 'clear') {
        ops.push({ store: row.store, op: 'clear' });
      }
    }

    if (ops.length) await apiFetch('/data/batch', { method: 'POST', body: { ops } });
    await db.outbox.bulkDelete(rows.map(r => r.seq));
  }
}

// Replaces local synced data with the account's data. Local-only meta keys are kept.
export async function pullFromServer() {
  const { stores } = await apiFetch('/data');
  suppressed = true;
  try {
    await db.transaction('rw', SYNC_STORES.map(s => db[s]), async () => {
      const keep = await db.meta.bulkGet([...LOCAL_ONLY_META]);
      for (const store of SYNC_STORES) await db[store].clear();
      await db.entries.bulkPut(stores.entries);
      await db.grammarPatterns.bulkPut(stores.grammarPatterns);
      await db.songs.bulkPut(stores.songs);
      await db.writingLog.bulkPut(stores.writingLog);
      await db.trackerItems.bulkPut(stores.trackerItems);
      await db.meta.bulkPut(stores.meta);
      await db.meta.bulkPut(keep.filter(Boolean));
    });
  } finally {
    suppressed = false;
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

  if (!prev) {
    await enqueueAllLocal();
  } else if (prev !== userId) {
    await clearLocalSynced();
  }

  try {
    await flushOutbox();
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
async function enqueueAllLocal() {
  const ops = [];
  for (const store of SYNC_STORES) {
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
