import React, { useState, useEffect, useMemo } from 'react';
import '../../styles/ds-practice.css';
import { SessionFrame } from './SessionTop';
import Illustration from '../../components/Illustration';
import SessionSetup from './SessionSetup';
import FlashcardsSession from './FlashcardsSession';
import MatchSession from './MatchSession';
import TestSession from './TestSession';
import PronunciationDrill from './PronunciationDrill';
import ShadowingMode from './ShadowingMode';
import TypeSession from './TypeSession';
import FillInSentence from './FillInSentence';
import ConjugationDrill from './ConjugationDrill';
import ChooseWords from './ChooseWords';
import { buildDueQueue, isLeech } from '../../lib/srs';
import { computeStreak } from '../../lib/utils';
import { useMeta } from '../../hooks/useMeta';
import { useLanguage } from '../../contexts/LanguageContext';

const SECONDS_PER_CARD = 20;

const Svg = ({ children, size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
);
const ICONS = {
  match: <><path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5" /></>,
  test: <path d="m5 12 5 5L20 7" />,
  type: <><rect x="2" y="6" width="20" height="12" rx="2" /><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10" /></>,
  fill: <><path d="M4 7h6M4 12h3M14 12h6M4 17h16" /><rect x="8.5" y="9.5" width="5" height="5" rx="1" /></>,
  conjugation: <><path d="M4 6h10M4 12h7M4 18h10" /><path d="m16 9 4 3-4 3" /></>,
  pronunciation: <><rect x="9" y="2" width="6" height="12" rx="3" /><path d="M5 10a7 7 0 0 0 14 0M12 17v5" /></>,
  shadowing: <><path d="M3 14v-2a9 9 0 0 1 18 0v2" /><rect x="3" y="14" width="4" height="7" rx="2" /><rect x="17" y="14" width="4" height="7" rx="2" /></>,
  review: <><path d="m12 3 9 5-9 5-9-5 9-5z" /><path d="m3 13 9 5 9-5" /></>,
};
const ARROW = <path d="M5 12h14M13 6l6 6-6 6" />;
const FLAME = <path d="M12 2c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5.5 1.5 1.5 2.5 3 2.5-1-2.5-1-5.5 0-8z" />;

export default function Practice({ entries, onUpdate, onMiss, practiceLaunch, onClearLaunch }) {
  const { language } = useLanguage();
  const { newPerDay, meta } = useMeta();
  // 'choose' (from Today) opens the word chooser with today's queue; other launches start a session.
  const [mode, setMode] = useState(() => (practiceLaunch?.mode === 'choose' || practiceLaunch?.items?.length ? practiceLaunch.mode : null));
  const [sessionKey, setSessionKey] = useState(0);
  const [sessionItems, setSessionItems] = useState(() => (practiceLaunch?.items?.length ? practiceLaunch.items : null));

  useEffect(() => {
    if (practiceLaunch) onClearLaunch?.();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Same queue as Today: reviews first, new words up to the daily goal.
  const dueQueue = useMemo(() => buildDueQueue(entries, newPerDay), [entries, newPerDay]);
  const leeches = useMemo(() => entries.filter(isLeech).sort((a, b) => (b.miss_count || 0) - (a.miss_count || 0)).slice(0, 8), [entries]);
  const streak = useMemo(() => computeStreak(entries, meta), [entries, meta]);
  const sentenceCount = entries.filter(e => e.subtype === 'sentence' && e.parent_id).length;
  const conjugationCount = entries.filter(e => e.subtype === 'conjugation' && e.parent_id).length;

  const back = () => { setMode(null); setSessionItems(null); };
  const launch = (m, items) => { setMode(m); setSessionItems(items); setSessionKey(k => k + 1); };

  // Sessions run full screen over a soft gradient of the theme.
  const session = (node) => <SessionFrame>{node}</SessionFrame>;

  if (mode === 'choose') {
    return <ChooseWords entries={entries} initial={sessionItems || dueQueue} onBack={back} onStart={(items) => { setMode('srs'); setSessionItems(items); setSessionKey(k => k + 1); }} />;
  }

  if (sessionItems && mode) {
    if (mode === 'srs' || mode === 'review') {
      // "Study more" starts a fresh session with new items, in this mode or the one given; the key resets the session state.
      const more = (items, m = mode) => { setMode(m); setSessionItems(items); setSessionKey(k => k + 1); };
      return session(<FlashcardsSession key={sessionKey} items={sessionItems} mode={mode} onUpdate={onUpdate} onExit={back} onMore={more} allEntries={entries} />);
    }
    if (mode === 'match') return session(<MatchSession items={sessionItems} onExit={back} onMiss={onMiss} />);
    if (mode === 'test') return session(<TestSession items={sessionItems} allItems={entries} onExit={back} onMiss={onMiss} />);
    if (mode === 'type') return session(<TypeSession items={sessionItems} onExit={back} />);
  }
  if (mode === 'pronunciation') return session(<PronunciationDrill allEntries={entries} onExit={back} />);
  if (mode === 'shadowing') return session(<ShadowingMode allEntries={entries} onExit={back} />);
  // These two build their own questions from sentences / conjugations; the card count chosen in setup caps them.
  if (mode === 'fill') return session(<FillInSentence allEntries={entries} limit={sessionItems?.length} onExit={back} />);
  if (mode === 'conjugation') return session(<ConjugationDrill allEntries={entries} limit={sessionItems?.length} onExit={back} />);

  if (mode) {
    return <SessionSetup mode={mode} entries={entries} onStart={(items) => setSessionItems(items)} onBack={back} />;
  }

  const minutes = Math.max(1, Math.round((dueQueue.length * SECONDS_PER_CARD) / 60));
  const modes = [
    { id: 'match', title: 'Match', desc: `Pair ${language} and English against the clock.`, skill: 'Recognition', time: '3 min' },
    { id: 'test', title: 'Quiz', desc: 'Multiple choice, typing and true or false, scored at the end.', skill: 'Recall', time: '5 min' },
    { id: 'type', title: 'Typing', desc: `See the meaning, type the ${language} word.`, skill: 'Writing', time: '5 min' },
    { id: 'fill', title: 'Fill in the blank', desc: sentenceCount ? 'Type the word missing from your example sentences.' : 'Needs example sentences on your words.', skill: 'Context', time: '4 min' },
    { id: 'conjugation', title: 'Conjugation drill', desc: conjugationCount ? 'Practise the verb forms you saved.' : 'Needs conjugation forms on your verbs.', skill: 'Grammar', time: '4 min' },
    { id: 'pronunciation', title: 'Pronunciation', desc: 'Hear a word, say it, get instant feedback.', skill: 'Speaking', time: '4 min' },
    { id: 'shadowing', title: 'Shadowing', desc: 'Repeat after the voice out loud, or write words again and again.', skill: 'Speaking · Writing', time: '6 min' },
    { id: 'review', title: 'Free practice', desc: 'Any words you choose, schedule unchanged.', skill: 'Any words', time: 'Open' },
  ];

  return (
    <div className="ks-pr">
      <header className="ks-td-head">
        <h1 className="ks-td-title">Practice<span>Pick a mode, or start today’s session.</span></h1>
        <div className="ks-td-util">
          {streak > 0 && <span className="ks-td-chip"><span className="ks-td-flame"><Svg size={16}>{FLAME}</Svg></span>{streak} {streak === 1 ? 'day' : 'days'}</span>}
          {dueQueue.length > 0 && <button className="ks-btn" onClick={() => launch('srs', dueQueue)}>Review · {dueQueue.length}</button>}
        </div>
      </header>

      {!entries.length ? (
        <section className="ks-card ks-pr-empty">
          <Illustration name="gamepad" size={160} />
          <h3>Nothing to practise yet</h3>
          <p>Add some words first, or add a unit’s words from Library.</p>
        </section>
      ) : (
        <div className="ks-pr-grid">
          <div className="ks-pr-left">
            <section className="ks-pr-hero ks-dots">
              <div className="ks-pr-orb-wrap"><div className="ks-pr-orb"><Illustration name="gamepad" size={236} /></div></div>
              <div className="ks-td-glass ks-pr-daily">
                <div className="ks-td-lbl">Recommended for today</div>
                <div className="ks-pr-daily-t">Daily session</div>
                {dueQueue.length ? (
                  <>
                    <div className="ks-pr-daily-d">{dueQueue.length} {dueQueue.length === 1 ? 'card' : 'cards'}, about {minutes} {minutes === 1 ? 'minute' : 'minutes'}.</div>
                    <div className="ks-pr-daily-row">
                      <button className="ks-pr-start" onClick={() => launch('srs', dueQueue)}>Start <Svg size={16}>{ARROW}</Svg></button>
                      <button className="ks-pr-link" onClick={() => setMode('choose')}>Choose words</button>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="ks-pr-daily-d">Nothing is due right now. Pick a mode, or practise any words you like.</div>
                    <div className="ks-pr-daily-row"><button className="ks-pr-start" onClick={() => setMode('review')}>Free practice <Svg size={16}>{ARROW}</Svg></button></div>
                  </>
                )}
              </div>
            </section>
            {leeches.length > 0 && (
              <section className="ks-card ks-pr-weak">
                <span className="ks-td-tag warn">{leeches.length} weak {leeches.length === 1 ? 'word' : 'words'}</span>
                <span className="ks-kr ks-pr-weak-w">{leeches.slice(0, 4).map(e => e.hangul).join(' · ')}</span>
                <button className="ks-btn-ghost" onClick={() => launch('review', leeches)}>Drill</button>
              </section>
            )}
          </div>

          <section className="ks-card ks-pr-modes">
            <div className="ks-td-hd ks-pr-modes-hd"><h3>All modes</h3><span className="ks-td-lbl">{modes.length} ways to practise</span></div>
            <ul>
              {modes.map((m, i) => (
                <li key={m.id}>
                  <button className="ks-pr-mode" onClick={() => setMode(m.id)}>
                    <span className={`ks-pr-ic ks-dots m${i % 2 ? 3 : 1}`}><span className="ks-pr-ic-in"><Svg size={17}>{ICONS[m.id]}</Svg></span></span>
                    <span className="ks-pr-mode-txt"><b>{m.title}</b><span>{m.desc}</span></span>
                    <span className="ks-pr-mode-tags"><span className="ks-td-tag">{m.skill}</span><span className="ks-td-tag">{m.time}</span></span>
                    <span className="ks-pr-go"><Svg size={16}>{ARROW}</Svg></span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </div>
  );
}
