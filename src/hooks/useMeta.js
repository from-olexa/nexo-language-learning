import { useCallback } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/database';
import { todayKey } from '../lib/utils';
import { cloudPushMeta } from '../lib/cloudSync';

export function useMeta() {
  const metaRow = useLiveQuery(() => db.meta.get('activity_dates'), []);
  const activityDates = metaRow ? (() => { try { return JSON.parse(metaRow.value); } catch { console.warn('[useMeta] bad activity_dates JSON'); return []; } })() : [];
  const meta = { activity_dates: activityDates };

  const autoplayRow = useLiveQuery(() => db.meta.get('autoplay_audio'), []);
  const autoplayAudio = autoplayRow?.value === 'true';

  const newPerDayRow = useLiveQuery(() => db.meta.get('new_per_day'), []);
  const newPerDay = newPerDayRow?.value != null ? (parseInt(newPerDayRow.value, 10) || 15) : 15;
  const setNewPerDay = useCallback(async (val) => {
    const clamped = Math.max(0, Math.min(200, Number(val)));
    await db.meta.put({ key: 'new_per_day', value: String(clamped) });
  }, []);

  const markActivity = useCallback(async () => {
    const today = todayKey();
    const current = metaRow ? (() => { try { return JSON.parse(metaRow.value); } catch { return []; } })() : [];
    const dates = Array.from(new Set([...current, today])).slice(-365);
    const value = JSON.stringify(dates);
    await db.meta.put({ key: 'activity_dates', value });
    cloudPushMeta('activity_dates', value);
  }, [metaRow]);

  const setAutoplayAudio = useCallback(async (val) => {
    const value = String(val);
    await db.meta.put({ key: 'autoplay_audio', value });
    cloudPushMeta('autoplay_audio', value);
  }, []);

  // Use async queries so useLiveQuery returns null (not found) vs undefined (loading).
  const languageRow = useLiveQuery(async () => (await db.meta.get('language')) ?? null, []);
  const ttsVoiceRow = useLiveQuery(async () => (await db.meta.get('tts_voice')) ?? null, []);
  // undefined = still loading; null = key absent; object = key present
  const language = languageRow === undefined ? undefined : (languageRow?.value || null);
  const tts_voice = ttsVoiceRow === undefined ? undefined : (ttsVoiceRow?.value ?? '');

  const langCodeRow = useLiveQuery(() => db.meta.get('lang_code'), []);
  const langCode = langCodeRow?.value || null;

  const setLanguageConfig = useCallback(async ({ language: lang, tts_voice: voice, lang_code: code }) => {
    await db.meta.put({ key: 'language', value: lang });
    await db.meta.put({ key: 'tts_voice', value: voice ?? '' });
    if (code !== undefined) await db.meta.put({ key: 'lang_code', value: code || '' });
    cloudPushMeta('language', lang);
    cloudPushMeta('tts_voice', voice ?? '');
  }, []);

  const darkModeRow = useLiveQuery(() => db.meta.get('dark_mode'), []);
  const darkMode = darkModeRow?.value === 'true';
  const setDarkMode = useCallback(async (val) => {
    await db.meta.put({ key: 'dark_mode', value: String(val) });
  }, []);

  return { meta, markActivity, autoplayAudio, setAutoplayAudio, language, tts_voice, langCode, setLanguageConfig, newPerDay, setNewPerDay, darkMode, setDarkMode };
}
