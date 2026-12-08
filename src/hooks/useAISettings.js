import { useCallback } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/database';

export function useAISettings() {
  const keyRow = useLiveQuery(() => db.meta.get('ai_api_key'), []);
  const providerRow = useLiveQuery(() => db.meta.get('ai_provider'), []);

  const apiKey = keyRow?.value ?? '';
  const provider = providerRow?.value ?? 'gemini';

  const setApiKey = useCallback(async (key) => {
    await db.meta.put({ key: 'ai_api_key', value: key.trim() });
  }, []);

  const setProvider = useCallback(async (p) => {
    await db.meta.put({ key: 'ai_provider', value: p });
  }, []);

  const saveSettings = useCallback(async (newProvider, newKey) => {
    await db.meta.put({ key: 'ai_provider', value: newProvider });
    await db.meta.put({ key: 'ai_api_key', value: newKey.trim() });
  }, []);

  return { apiKey, provider, setApiKey, setProvider, saveSettings };
}
