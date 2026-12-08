import { db } from './database';
import { migrateLegacy } from '../lib/parsers';

export async function runMigration() {
  const alreadyMigrated = await db.meta.get('migrated');
  if (alreadyMigrated) return { skipped: true };

  const existingCount = await db.entries.count();
  if (existingCount > 0) {
    await db.meta.put({ key: 'migrated', value: 'true' });
    return { skipped: true };
  }

  let stored = [];
  let loadedFromLegacy = false;

  if (typeof window !== 'undefined' && window.storage) {
    try {
      const r = await window.storage.get('korean_vocab_v2');
      if (r?.value) stored = JSON.parse(r.value);
    } catch {}
    if (!stored.length) {
      try {
        const legacy = await window.storage.get('korean_vocab_v1');
        if (legacy?.value) { stored = JSON.parse(legacy.value); loadedFromLegacy = true; }
      } catch {}
    }
    stored = (Array.isArray(stored) ? stored : []).map(e => ({
      type: 'word', subtype: null, parent_id: null, formality: '', notes: '', ...e,
    }));
    stored = migrateLegacy(stored);

    try {
      const m = await window.storage.get('korean_vocab_meta_v1');
      if (m?.value) {
        const metaObj = JSON.parse(m.value);
        if (metaObj.activity_dates?.length) {
          await db.meta.put({ key: 'activity_dates', value: JSON.stringify(metaObj.activity_dates) });
        }
      }
    } catch {}
  }

  if (stored.length) await db.entries.bulkPut(stored);
  await db.meta.put({ key: 'migrated', value: 'true' });

  return { loadedFromLegacy, count: stored.length };
}
