import { useCallback } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/database';
import { uuid, nowISO } from '../lib/utils';
import { cloudPush, cloudDelete } from '../lib/cloudSync';

export function createSong(partial = {}) {
  return {
    id: uuid(),
    title: '',
    artist: '',
    level: '',
    tags: [],
    lines: [],
    progressLine: -1,
    date_added: nowISO(),
    ...partial,
  };
}

export function useSongs() {
  const songs = useLiveQuery(() => db.songs.orderBy('date_added').reverse().toArray(), []) ?? [];

  const saveSong = useCallback(async (song) => {
    await db.songs.put(song);
    cloudPush('songs', song);
  }, []);

  const deleteSong = useCallback(async (id) => {
    await db.songs.delete(id);
    cloudDelete('songs', id);
  }, []);

  return { songs, saveSong, deleteSong };
}
