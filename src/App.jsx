import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { useEntries } from './hooks/useEntries';
import { useMeta } from './hooks/useMeta';
import { runMigration } from './db/migrate-legacy';
import { initSpeech, configureAudio } from './lib/audio';
import { isDue, buildDueQueue } from './lib/srs';
import { LanguageContext } from './contexts/LanguageContext';
import Onboarding from './views/Onboarding';
import { buildStarterData } from './lib/starter-data';
import Sidebar from './components/Sidebar';
import Today from './views/Today';
import Vocabulary from './views/Vocabulary';
import Grammar from './views/Grammar';
import Practice from './views/Practice';
import Songs from './views/Songs';
import Writing from './views/Writing';
import Tools from './views/Tools';
import Stats from './views/Stats';
import Tracker from './views/Tracker';
import Placeholder from './views/Placeholder';
import AuthPage from './views/AuthPage';
import LoadingScreen from './components/LoadingScreen';
import { useAuth } from './contexts/AuthContext';
import { NAV_MAIN } from './constants';

const VALID_VIEWS = new Set(NAV_MAIN.flatMap(g => g.items.map(i => i.id)));
const hashView = () => {
  const h = window.location.hash.slice(1);
  return VALID_VIEWS.has(h) ? h : 'today';
};

export default function App() {
  const { user, syncing } = useAuth();
  const [view, setView] = useState(hashView);
  const [toast, setToast] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [practiceLaunch, setPracticeLaunch] = useState(null);

  const { entries, addEntry, addEntries, updateEntry, upsertWordWithChildren, deleteEntry, clearAll } = useEntries();
  const { meta, markActivity, language, tts_voice, langCode, setLanguageConfig, newPerDay, setNewPerDay, darkMode, setDarkMode } = useMeta();

  const SCRIPT_FONTS = { ko: 'Noto Sans KR', ja: 'Noto Sans JP', zh: 'Noto Sans SC', ar: 'Noto Sans Arabic', he: 'Noto Sans Hebrew' };
  const RTL_LANGS = new Set(['ar', 'he']);
  const script = langCode?.split('-')[0];
  const fontTarget = SCRIPT_FONTS[script] || null;
  const isRTL = RTL_LANGS.has(script);

  useEffect(() => {
    document.body.style.background = darkMode ? '#111118' : '';
  }, [darkMode]);

  useEffect(() => {
    runMigration().catch(console.error);
    initSpeech();
  }, []);

  useEffect(() => {
    if (!script || script === 'ko') return;
    const families = { ja: 'Noto+Sans+JP', zh: 'Noto+Sans+SC', ar: 'Noto+Sans+Arabic', he: 'Noto+Sans+Hebrew' };
    const family = families[script];
    if (!family || document.getElementById(`font-${script}`)) return;
    const link = document.createElement('link');
    link.id = `font-${script}`;
    link.rel = 'stylesheet';
    link.href = `https://fonts.googleapis.com/css2?family=${family}:wght@400;500;600;700&display=swap`;
    document.head.appendChild(link);
  }, [script]);

  useEffect(() => {
    const onHash = () => { const v = hashView(); setView(v); };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    if (tts_voice !== undefined) configureAudio(tts_voice);
  }, [tts_voice]);

  const flash = useCallback((msg, kind = 'default') => {
    setToast({ msg, kind });
    setTimeout(() => setToast(null), 2400);
  }, []);

  const handleAddEntry = useCallback(async (entry) => {
    await addEntry(entry);
    await markActivity();
  }, [addEntry, markActivity]);

  const handleAddEntries = useCallback(async (items) => {
    await addEntries(items);
    await markActivity();
  }, [addEntries, markActivity]);

  const handleUpdateEntry = useCallback(async (id, patch) => {
    await updateEntry(id, patch);
    await markActivity();
  }, [updateEntry, markActivity]);

  const handleUpsertWordWithChildren = useCallback(async (word, children) => {
    await upsertWordWithChildren(word, children);
    await markActivity();
  }, [upsertWordWithChildren, markActivity]);

  const handleDeleteEntry = useCallback(async (id) => {
    await deleteEntry(id);
    await markActivity();
  }, [deleteEntry, markActivity]);

  const handleMiss = useCallback(async (id) => {
    const entry = entries?.find(e => e.id === id);
    if (!entry) return;
    await updateEntry(id, { ...entry, miss_count: (entry.miss_count || 0) + 1 });
  }, [entries, updateEntry]);

  const counts = useMemo(() => {
    if (!entries) return { today: null, vocab: 0, practice: null };
    const due = buildDueQueue(entries, newPerDay).length;
    return {
      today: due || null,
      vocab: entries.filter(e => e.type === 'word').length,
      practice: due || null,
    };
  }, [entries, newPerDay]);

  // Saves the onboarding choices. The language is written last, so the app opens only when everything else is saved.
  const finishOnboarding = async ({ starter, newPerDay: goal, ...config }) => {
    await setNewPerDay(goal);
    if (starter) await handleAddEntries(buildStarterData());
    await setLanguageConfig(config);
  };

  const navigate = (id) => { setView(id); window.location.hash = id; setSidebarOpen(false); };

  // Nothing is shown until the session is known and the account data is loaded.
  if (user === undefined || syncing) {
    return <div className="ks-root"><LoadingScreen message={syncing ? 'Syncing' : 'Loading'} /></div>;
  }
  if (user === null) {
    return <div className="ks-root"><AuthPage /></div>;
  }

  if (entries === undefined || language === undefined) {
    return <div className="ks-root"><LoadingScreen /></div>;
  }

  if (language === null) {
    return <div className="ks-root"><Onboarding onComplete={finishOnboarding} /></div>;
  }

  return (
    <LanguageContext.Provider value={{ language: language || 'Korean', tts_voice: tts_voice || '' }}>
    <div className={`ks-root${darkMode ? ' dark' : ''}`} dir={isRTL ? 'rtl' : undefined} style={fontTarget ? { '--font-target': `'${fontTarget}'` } : undefined}>
      <button className="ks-sidebar-toggle" onClick={() => setSidebarOpen(o => !o)} aria-label="Menu">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
      </button>

      <div
        className={`ks-sidebar-overlay ${sidebarOpen ? 'visible' : ''}`}
        onClick={() => setSidebarOpen(false)}
      />
      <Sidebar
        view={view} onNavigate={navigate} counts={counts}
        open={sidebarOpen}
        language={language}
        darkMode={darkMode} onToggleDark={() => setDarkMode(!darkMode)}
      />

      <main className="ks-main">
        <div className="ks-main-inner">
          {view === 'today'    && <Today entries={entries} meta={meta} setView={navigate} onLaunch={setPracticeLaunch} />}
          {view === 'stats'    && <Stats entries={entries} meta={meta} />}
          {view === 'tracker'  && <Tracker />}
          {view === 'vocab'    && <Vocabulary entries={entries} onAdd={handleAddEntry} onAddMany={handleAddEntries} onUpdate={handleUpdateEntry} onDelete={handleDeleteEntry} onUpsertWithChildren={handleUpsertWordWithChildren} flash={flash} />}
          {view === 'grammar'  && <Grammar />}
          {view === 'practice' && <Practice entries={entries} onUpdate={handleUpdateEntry} onMiss={handleMiss} practiceLaunch={practiceLaunch} onClearLaunch={() => setPracticeLaunch(null)} />}
          {view === 'songs'    && <Songs onSaveWord={handleUpsertWordWithChildren} flash={flash} />}

          {view === 'writing'  && <Writing />}
          {view === 'tools'    && <Tools entries={entries} onAddMany={handleAddEntries} flash={flash} clearAll={clearAll} onSaveLanguageConfig={setLanguageConfig} />}
        </div>
      </main>

      {toast && <div className={`ks-toast ${toast.kind}`}>{toast.msg}</div>}
    </div>
    </LanguageContext.Provider>
  );
}
