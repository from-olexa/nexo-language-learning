import { useCallback } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/database';
import { cloudClear } from '../lib/cloudSync';

export function useEntries() {
  const entries = useLiveQuery(() => db.entries.toArray(), []);

  const addEntry = useCallback(async (entry) => {
    await db.entries.put(entry);
  }, []);

  const addEntries = useCallback(async (items) => {
    await db.entries.bulkPut(items);
  }, []);

  const updateEntry = useCallback(async (_id, patch) => {
    await db.entries.put(patch);
  }, []);

  const upsertWordWithChildren = useCallback(async (word, children) => {
    await db.transaction('rw', db.entries, async () => {
      await db.entries.put(word);
      await db.entries.where('parent_id').equals(word.id).delete();
      if (children.length) await db.entries.bulkPut(children);
    });
  }, []);

  const deleteEntry = useCallback(async (id) => {
    await db.transaction('rw', db.entries, async () => {
      await db.entries.delete(id);
      await db.entries.where('parent_id').equals(id).delete();
    });
  }, []);

  const clearAll = useCallback(async () => {
    await db.entries.clear();
    cloudClear('entries');
  }, []);

  return { entries, addEntry, addEntries, updateEntry, upsertWordWithChildren, deleteEntry, clearAll };
}
