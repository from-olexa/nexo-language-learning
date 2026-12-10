import { useCallback } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/database';
import { todayKey } from '../lib/utils';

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
  }, [metaRow]);

  const setAutoplayAudio = useCallback(async (val) => {
    const value = String(val);
    await db.meta.put({ key: 'autoplay_audio', value });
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
  }, []);

  const darkModeRow = useLiveQuery(() => db.meta.get('dark_mode'), []);
  const darkMode = darkModeRow?.value === 'true';
  const setDarkMode = useCallback(async (val) => {
    await db.meta.put({ key: 'dark_mode', value: String(val) });
  }, []);

  // New design theme (see src/lib/themes.js); synced with the account like the other settings.
  const themeRow = useLiveQuery(() => db.meta.get('theme'), []);
  const theme = themeRow?.value || null;
  const setTheme = useCallback(async (val) => {
    await db.meta.put({ key: 'theme', value: val });
  }, []);

  // Font pair chosen separately from the colours (see FONTS in src/lib/themes.js).
  const fontRow = useLiveQuery(() => db.meta.get('font'), []);
  const font = fontRow?.value || null;
  const setFont = useCallback(async (val) => {
    await db.meta.put({ key: 'font', value: val });
  }, []);

  // Highlight colour for themes that take one (ACCENTS in src/lib/themes.js).
  const accentRow = useLiveQuery(() => db.meta.get('accent'), []);
  const accent = accentRow?.value || null;
  const setAccent = useCallback(async (val) => {
    await db.meta.put({ key: 'accent', value: val });
  }, []);

  // The name the app greets you with; empty means "use the first name from the Google account".
  const displayNameRow = useLiveQuery(() => db.meta.get('display_name'), []);
  const displayName = displayNameRow?.value || '';
  const setDisplayName = useCallback(async (val) => {
    await db.meta.put({ key: 'display_name', value: String(val).trim() });
  }, []);

  return { meta, markActivity, autoplayAudio, setAutoplayAudio, language, tts_voice, langCode, setLanguageConfig, newPerDay, setNewPerDay, darkMode, setDarkMode, theme, setTheme, font, setFont, accent, setAccent, displayName, setDisplayName };
}
