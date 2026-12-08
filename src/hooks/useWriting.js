import { useCallback } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/database';
import { uuid, nowISO } from '../lib/utils';
import { cloudPush, cloudDelete } from '../lib/cloudSync';

export function createWritingEntry(partial = {}) {
  return {
    id: uuid(),
    date_added: nowISO(),
    topic: '',
    korean: '',
    corrections: [],
    notes: '',
    tags: [],
    ...partial,
  };
}

export function useWriting() {
  const entries = useLiveQuery(
    () => db.writingLog.orderBy('date_added').reverse().toArray(),
    []
  ) ?? [];

  const saveEntry = useCallback(async (entry) => {
    await db.writingLog.put(entry);
    cloudPush('writingLog', entry);
  }, []);

  const deleteEntry = useCallback(async (id) => {
    await db.writingLog.delete(id);
    cloudDelete('writingLog', id);
  }, []);

  return { entries, saveEntry, deleteEntry };
}
