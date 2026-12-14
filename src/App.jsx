import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { useEntries } from './hooks/useEntries';
import { useMeta } from './hooks/useMeta';
import { runMigration } from './db/migrate-legacy';
import { missingAutoTags } from './lib/autoTags';
import { initSpeech, configureAudio } from './lib/audio';
import { isDue, buildDueQueue } from './lib/srs';
import { LanguageContext } from './contexts/LanguageContext';
import Onboarding from './views/Onboarding';
import { buildStarterData } from './lib/starter-data';
import SideNav from './components/SideNav';
import Today from './views/TodayDS';
import Vocabulary from './views/Vocabulary';
import Grammar from './views/Grammar';
import Practice from './views/Practice';
import Songs from './views/Songs';
import Library from './views/Library';
import Writing from './views/Writing';
import Tools from './views/Tools';
import Tracker from './views/Tracker';
import AuthPage from './views/AuthPage';
import LoadingScreen from './components/LoadingScreen';
import { useAuth } from './contexts/AuthContext';
import { NAV_MAIN } from './constants';
import { todayKey, dayKey } from './lib/utils';
import { themeVars, DEFAULT_THEME, DEFAULT_FONT, DEFAULT_ACCENT } from './lib/themes';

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
  // Bumped on every launch so Practice remounts and picks it up even when it is already open.
  const [launchNonce, setLaunchNonce] = useState(0);
  const [addOnOpen, setAddOnOpen] = useState(false); // Words opens with the Add word dialog
  const [wordsPreset, setWordsPreset] = useState(null); // Words opens with a filter on ('today' from Today)
  const launchPractice = useCallback((launch) => { setPracticeLaunch(launch); setLaunchNonce(n => n + 1); }, []);
  // The side menu can collapse to an icon rail; remembered per browser.
  const [navCollapsed, setNavCollapsed] = useState(() => {
    try { return localStorage.getItem('nexo_nav_collapsed') === '1'; } catch { return false; }
  });
  const toggleNavCollapsed = () => setNavCollapsed(c => {
    try { localStorage.setItem('nexo_nav_collapsed', c ? '' : '1'); } catch { /* storage unavailable */ }
    return !c;
  });

  const { entries, addEntry, addEntries, updateEntry, upsertWordWithChildren, deleteEntry, clearAll } = useEntries();
  const { meta, markActivity, language, tts_voice, langCode, setLanguageConfig, newPerDay, setNewPerDay, theme, setTheme, font, setFont, accent, setAccent, displayName, setDisplayName } = useMeta();

  const SCRIPT_FONTS = { ko: 'Noto Sans KR', ja: 'Noto Sans JP', zh: 'Noto Sans SC', ar: 'Noto Sans Arabic', he: 'Noto Sans Hebrew' };
  const RTL_LANGS = new Set(['ar', 'he']);
  const script = langCode?.split('-')[0];
  const fontTarget = SCRIPT_FONTS[script] || null;
  const isRTL = RTL_LANGS.has(script);

  const [cachedLook] = useState(() => { try { return JSON.parse(localStorage.getItem('nexo_look')) || {}; } catch { return {}; } });
  useEffect(() => {
    if (!theme && !font && !accent) return;
    try { localStorage.setItem('nexo_look', JSON.stringify({ theme, font, accent })); } catch { /* storage unavailable */ }
  }, [theme, font, accent]);

  // Auto tags (src/lib/autoTags.js): question words get "question-words", whichever way they were added.
  // Writes only when a word still lacks its tag, so this settles after one pass.
  useEffect(() => {
    if (!entries || !language) return;
    const fix = missingAutoTags(entries, language);
    if (fix.length) addEntries(fix).catch(console.error);
  }, [entries, language, addEntries]);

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

  // Today's goal for the side menu: cards reviewed today out of reviewed + still due.
  const goal = useMemo(() => {
    if (!entries) return null;
    const today = todayKey();
    const done = entries.filter(e => e.last_reviewed && dayKey(e.last_reviewed) === today).length;
    return { done, total: done + (counts.today || 0) };
  }, [entries, counts.today]);

  // Saves the onboarding choices. The language is written last, so the app opens only when everything else is saved.
  const finishOnboarding = async ({ starter, newPerDay: goal, ...config }) => {
    await setNewPerDay(goal);
    if (starter) await handleAddEntries(buildStarterData());
    await setLanguageConfig(config);
  };

  const startReview = () => {
    const queue = buildDueQueue(entries || [], newPerDay);
    if (!queue.length) { navigate('today'); return; }
    launchPractice({ mode: 'srs', items: queue });
    navigate('practice');
  };

  const navigate = (id) => { setView(id); window.location.hash = id; setSidebarOpen(false); setAddOnOpen(false); setWordsPreset(null); };
  const openAddWord = () => { navigate('vocab'); setAddOnOpen(true); };
  const openTodayWords = () => { navigate('vocab'); setWordsPreset('today'); };

  // Every screen, including loading, sign-in and onboarding, uses the chosen theme (or the default one).
  // The last choice is kept in this browser too, so the first frame (before account data loads) has the right look.
  const look = { theme: theme || cachedLook.theme || DEFAULT_THEME, font: font || cachedLook.font || DEFAULT_FONT, accent: accent || cachedLook.accent || DEFAULT_ACCENT };
  const rootStyle = { ...(fontTarget ? { '--font-target': `'${fontTarget}'` } : {}), ...themeVars(look.theme, look.font, look.accent) };
  // A plain function, not a component, so the screen inside is never remounted.
  const root = (children) => <div className="ks-root ks-ds" style={rootStyle}>{children}</div>;

  // Nothing is shown until the session is known and the account data is loaded.
  if (user === undefined || syncing) {
    return root(<LoadingScreen message={syncing ? 'Syncing' : 'Loading'} />);
  }
  if (user === null) {
    return root(<AuthPage />);
  }

  if (entries === undefined || language === undefined) {
    return root(<LoadingScreen />);
  }

  if (language === null) {
    return root(<Onboarding onComplete={finishOnboarding} />);
  }

  return (
    <LanguageContext.Provider value={{ language: language || 'Korean', tts_voice: tts_voice || '' }}>
    <div className={`ks-root ks-ds${navCollapsed ? ' nav-rail' : ''}`} dir={isRTL ? 'rtl' : undefined} style={rootStyle}>
      <button className="ks-sidebar-toggle" onClick={() => setSidebarOpen(o => !o)} aria-label="Menu">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
      </button>

      <div
        className={`ks-sidebar-overlay ${sidebarOpen ? 'visible' : ''}`}
        onClick={() => setSidebarOpen(false)}
      />
      <SideNav
        view={view} onNavigate={navigate} counts={counts} goal={goal}
        open={sidebarOpen} displayName={displayName}
        collapsed={navCollapsed} onToggleCollapsed={toggleNavCollapsed}
      />

      <main className="ks-main">
        <div className="ks-main-inner">
          {view === 'today'    && <Today entries={entries} meta={meta} setView={navigate} onLaunch={launchPractice} displayName={displayName} onAddWords={openAddWord} onOpenTodayWords={openTodayWords} />}
          {view === 'tracker'  && <Tracker />}
          {view === 'vocab'    && <Vocabulary entries={entries} onAdd={handleAddEntry} onAddMany={handleAddEntries} onUpdate={handleUpdateEntry} onDelete={handleDeleteEntry} onUpsertWithChildren={handleUpsertWordWithChildren} flash={flash} startAdding={addOnOpen} preset={wordsPreset} onPractise={(items) => { launchPractice({ mode: 'review', items }); navigate('practice'); }} />}
          {view === 'grammar'  && <Grammar />}
          {view === 'practice' && <Practice key={launchNonce} entries={entries} onUpdate={handleUpdateEntry} onMiss={handleMiss} practiceLaunch={practiceLaunch} onClearLaunch={() => setPracticeLaunch(null)} />}
          {view === 'library'  && <Library entries={entries} onAddMany={handleAddEntries} flash={flash} />}
          {view === 'songs'    && <Songs onSaveWord={handleUpsertWordWithChildren} flash={flash} entries={entries} />}

          {view === 'writing'  && <Writing onOpenSettings={() => navigate('tools')} />}
          {view === 'tools'    && <Tools entries={entries} onAddMany={handleAddEntries} flash={flash} clearAll={clearAll} onSaveLanguageConfig={setLanguageConfig} theme={look.theme} onSetTheme={setTheme} font={look.font} onSetFont={setFont} accent={look.accent} onSetAccent={setAccent} displayName={displayName} onSetDisplayName={setDisplayName} />}
        </div>
      </main>

      {toast && <div className={`ks-toast ${toast.kind}`}>{toast.msg}</div>}
    </div>
    </LanguageContext.Provider>
  );
}
