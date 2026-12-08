import { useCallback } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/database';
import { cloudPush, cloudPushMany, cloudDelete } from '../lib/cloudSync';

export function useTracker() {
  const items = useLiveQuery(() => db.trackerItems.orderBy('order').toArray(), []) ?? [];

  const importItems = useCallback(async (newItems) => {
    await db.trackerItems.clear();
    await db.trackerItems.bulkAdd(newItems);
    cloudPushMany('trackerItems', newItems).catch(() => {});
  }, []);

  const toggleItem = useCallback(async (id, checked) => {
    await db.trackerItems.update(id, {
      checked,
      date_checked: checked ? new Date().toISOString() : null,
    });
    const item = await db.trackerItems.get(id);
    if (item) cloudPush('trackerItems', item);
  }, []);

  const updateItem = useCallback(async (id, text) => {
    await db.trackerItems.update(id, { text });
    const item = await db.trackerItems.get(id);
    if (item) cloudPush('trackerItems', item);
  }, []);

  const deleteItem = useCallback(async (id) => {
    await db.trackerItems.delete(id);
    cloudDelete('trackerItems', id);
  }, []);

  const addItem = useCallback(async (level, category, text) => {
    const all = await db.trackerItems.orderBy('order').toArray();
    const maxOrder = all.length > 0 ? Math.max(...all.map(i => i.order)) : -1;
    const item = {
      id: crypto.randomUUID(),
      level,
      category,
      text,
      checked: false,
      order: maxOrder + 1,
      date_added: new Date().toISOString(),
      date_checked: null,
    };
    await db.trackerItems.add(item);
    cloudPush('trackerItems', item);
  }, []);

  const clearAll = useCallback(async () => {
    await db.trackerItems.clear();
  }, []);

  return { items, importItems, toggleItem, updateItem, deleteItem, addItem, clearAll };
}
