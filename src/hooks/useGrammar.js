import { useCallback } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/database';
import { applySM2 } from '../lib/srs';
import { cloudPush, cloudDelete } from '../lib/cloudSync';

export function useGrammar() {
  const patterns = useLiveQuery(() => db.grammarPatterns.toArray(), []) ?? [];

  const addPattern = useCallback(async (pattern) => {
    await db.grammarPatterns.put(pattern);
    cloudPush('grammarPatterns', pattern);
  }, []);

  const updatePattern = useCallback(async (_id, patch) => {
    await db.grammarPatterns.put(patch);
    cloudPush('grammarPatterns', patch);
  }, []);

  const deletePattern = useCallback(async (id) => {
    await db.grammarPatterns.delete(id);
    cloudDelete('grammarPatterns', id);
  }, []);

  const applyGrammarSRS = useCallback(async (pattern, quality) => {
    const updated = applySM2(pattern, quality);
    await db.grammarPatterns.put(updated);
    cloudPush('grammarPatterns', updated);
  }, []);

  return { patterns, addPattern, updatePattern, deletePattern, applyGrammarSRS };
}
