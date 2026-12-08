import { supabase } from './supabase';
import { db } from '../db/database';

// Current authenticated user id — set by AuthContext on login/logout
let _userId = null;
export const setCloudUser = (uid) => { _userId = uid; };
export const getCloudUser = () => _userId;

// ── Table name mapping: Dexie table → Supabase table ──────────────────────
const CLOUD_TABLE = {
  entries:        'vocab_entries',
  grammarPatterns:'grammar_patterns',
  songs:          'songs',
  writingLog:     'writing_log',
  trackerItems:   'tracker_items',
};

// Field name mapping for tables with reserved-word or camelCase column names
function toCloud(dexieTable, data) {
  if (dexieTable === 'songs') {
    const { progressLine, ...rest } = data;
    return { ...rest, user_id: _userId, progress_line: progressLine ?? -1 };
  }
  if (dexieTable === 'trackerItems') {
    const { text, order, ...rest } = data;
    return { ...rest, user_id: _userId, item_text: text, sort_order: order ?? 0 };
  }
  return { ...data, user_id: _userId };
}

function fromCloud(dexieTable, row) {
  const { user_id, ...data } = row;
  if (dexieTable === 'songs') {
    const { progress_line, ...rest } = data;
    return { ...rest, progressLine: progress_line ?? -1 };
  }
  if (dexieTable === 'trackerItems') {
    const { item_text, sort_order, ...rest } = data;
    return { ...rest, text: item_text, order: sort_order ?? 0 };
  }
  return data;
}

// ── Per-item push / delete ─────────────────────────────────────────────────
export async function cloudPush(dexieTable, data) {
  if (!supabase || !_userId) return;
  const { error } = await supabase.from(CLOUD_TABLE[dexieTable]).upsert(toCloud(dexieTable, data));
  if (error) console.error('[cloud] push error', dexieTable, error.message);
}

export async function cloudPushMany(dexieTable, items) {
  if (!supabase || !_userId || !items.length) return;
  const rows = items.map(item => toCloud(dexieTable, item));
  const { error } = await supabase.from(CLOUD_TABLE[dexieTable]).upsert(rows);
  if (error) throw new Error(`${CLOUD_TABLE[dexieTable]}: ${error.message}`);
}

export async function cloudDelete(dexieTable, id) {
  if (!supabase || !_userId) return;
  const { error } = await supabase.from(CLOUD_TABLE[dexieTable]).delete()
    .eq('id', id).eq('user_id', _userId);
  if (error) console.error('[cloud] delete error', dexieTable, error.message);
}

export async function cloudDeleteChildrenOf(parentId) {
  if (!supabase || !_userId) return;
  const { error } = await supabase.from('vocab_entries').delete()
    .eq('parent_id', parentId).eq('user_id', _userId);
  if (error) console.error('[cloud] deleteChildren error', error.message);
}

// ── Meta (key-value) ───────────────────────────────────────────────────────
export async function cloudPushMeta(key, value) {
  if (!supabase || !_userId) return;
  const { error } = await supabase.from('user_meta').upsert({ user_id: _userId, key, value });
  if (error) console.error('[cloud] meta push error', key, error.message);
}

// ── Full pull — load all cloud data into Dexie (called on login) ───────────
export async function pullAll(userId) {
  if (!supabase) return;

  // These keys are intentionally local-only — never synced to cloud.
  // Save them before any potential clear so they survive the pull.
  const [localAiKey, localAiProvider, storedUser] = await Promise.all([
    db.meta.get('ai_api_key'),
    db.meta.get('ai_provider'),
    db.meta.get('_cloud_user_id'),
  ]);
  // If the same user is reloading (not a different account logging in),
  // skip the clear and use bulkPut (upsert) to avoid overwriting locally-written
  // entries that haven't synced to cloud yet (fire-and-forget push failures).
  const isSameUser = storedUser?.value === userId;

  const [e, g, s, w, m] = await Promise.all([
    supabase.from('vocab_entries').select('*').eq('user_id', userId),
    supabase.from('grammar_patterns').select('*').eq('user_id', userId),
    supabase.from('songs').select('*').eq('user_id', userId),
    supabase.from('writing_log').select('*').eq('user_id', userId),
    supabase.from('user_meta').select('*').eq('user_id', userId),
  ]);

  // Surface errors from core tables so the user sees what failed instead of a false success.
  if (e.error) throw new Error(`vocab_entries: ${e.error.message}`);
  if (g.error) throw new Error(`grammar_patterns: ${g.error.message}`);
  if (s.error) throw new Error(`songs: ${s.error.message}`);
  if (w.error) throw new Error(`writing_log: ${w.error.message}`);
  if (m.error) throw new Error(`user_meta: ${m.error.message}`);

  // tracker_items is optional — table may not exist in older deployments.
  let t = { data: [] };
  try {
    const res = await supabase.from('tracker_items').select('*').eq('user_id', userId);
    if (!res.error) t = res;
  } catch (_) { /* table absent — skip silently */ }

  await db.transaction('rw', [db.entries, db.grammarPatterns, db.songs, db.writingLog, db.meta, db.trackerItems], async () => {
    if (!isSameUser) {
      // Different user logging in — wipe local data for proper account isolation.
      await Promise.all([
        db.entries.clear(), db.grammarPatterns.clear(),
        db.songs.clear(), db.writingLog.clear(), db.meta.clear(), db.trackerItems.clear(),
      ]);
    }

    if (e.data?.length) await db.entries.bulkPut(e.data.map(r => fromCloud('entries', r)));
    if (g.data?.length) await db.grammarPatterns.bulkPut(g.data.map(r => fromCloud('grammarPatterns', r)));
    if (s.data?.length) await db.songs.bulkPut(s.data.map(r => fromCloud('songs', r)));
    if (w.data?.length) await db.writingLog.bulkPut(w.data.map(r => fromCloud('writingLog', r)));
    if (t.data?.length) await db.trackerItems.bulkPut(t.data.map(r => fromCloud('trackerItems', r)));
    if (m.data?.length) {
      for (const row of m.data) await db.meta.put({ key: row.key, value: row.value });
    }

    // Restore local-only keys (never in cloud, must survive any clear).
    if (localAiKey) await db.meta.put(localAiKey);
    if (localAiProvider) await db.meta.put(localAiProvider);
    // Track which user's data is currently in local DB.
    await db.meta.put({ key: '_cloud_user_id', value: userId });
  });
}

// ── Full push — upload existing local data on first signup ─────────────────
export async function pushAllExisting(userId) {
  if (!supabase) return;
  const prev = _userId;
  _userId = userId;
  const [entries, grammar, songs, writing, tracker, metaRows] = await Promise.all([
    db.entries.toArray(), db.grammarPatterns.toArray(),
    db.songs.toArray(), db.writingLog.toArray(),
    db.trackerItems.toArray(), db.meta.toArray(),
  ]);
  await Promise.all([
    entries.length  && cloudPushMany('entries', entries),
    grammar.length  && cloudPushMany('grammarPatterns', grammar),
    songs.length    && cloudPushMany('songs', songs),
    writing.length  && cloudPushMany('writingLog', writing),
    // tracker_items may not exist in cloud yet — wrap so it doesn't block the sync
    tracker.length  && cloudPushMany('trackerItems', tracker).catch(err => console.warn('[cloud] tracker push skipped:', err.message)),
    ...metaRows.map(r => cloudPushMeta(r.key, r.value)),
  ].filter(Boolean));
  _userId = prev;
}

// ── Manual sync — push all local data then pull cloud back ────────────────
export async function syncNow() {
  if (!supabase || !_userId) throw new Error('Not logged in');
  await pushAllExisting(_userId);
  await pullAll(_userId);
}

// ── Full wipe — clear all user data from cloud (danger zone) ──────────────
export async function clearAllCloud() {
  if (!supabase || !_userId) return;
  await Promise.all([
    supabase.from('vocab_entries').delete().eq('user_id', _userId),
    supabase.from('grammar_patterns').delete().eq('user_id', _userId),
    supabase.from('songs').delete().eq('user_id', _userId),
    supabase.from('writing_log').delete().eq('user_id', _userId),
    supabase.from('user_meta').delete().eq('user_id', _userId),
  ]);
}
