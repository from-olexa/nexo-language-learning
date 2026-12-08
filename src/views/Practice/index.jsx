import React, { useState, useEffect, useMemo } from 'react';
import PageHeader from '../../components/PageHeader';
import SessionSetup from './SessionSetup';
import FlashcardsSession from './FlashcardsSession';
import MatchSession from './MatchSession';
import TestSession from './TestSession';
import PronunciationDrill from './PronunciationDrill';
import ShadowingMode from './ShadowingMode';
import TypeSession from './TypeSession';
import GrammarSession from '../Grammar/GrammarSession';
import { useGrammar } from '../../hooks/useGrammar';
import { isDue } from '../../lib/srs';
import { useLanguage } from '../../contexts/LanguageContext';

export default function Practice({ entries, onUpdate, onMiss, practiceLaunch, onClearLaunch }) {
  const { language } = useLanguage();
  const { patterns } = useGrammar();
  const [mode, setMode] = useState(() => {
    if (practiceLaunch?.items?.length) return practiceLaunch.mode;
    return null;
  });
  const [sessionItems, setSessionItems] = useState(() => {
    if (practiceLaunch?.items?.length) return practiceLaunch.items;
    return null;
  });

  useEffect(() => {
    if (practiceLaunch) onClearLaunch?.();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const dueCount = useMemo(() => entries.filter(isDue).length, [entries]);

  if (!entries.length) {
    return (
      <>
        <PageHeader title="Practice" />
        <div className="ks-card ks-empty" style={{ padding: '60px 20px' }}>
          No entries to practice yet. Add some vocabulary first.
        </div>
      </>
    );
  }

  const back = () => { setMode(null); setSessionItems(null); };

  if (sessionItems && mode) {
    if (mode === 'srs' || mode === 'review') return <FlashcardsSession items={sessionItems} mode={mode} onUpdate={onUpdate} onExit={back} allEntries={entries} />;
    if (mode === 'match') return <MatchSession items={sessionItems} onExit={back} onMiss={onMiss} />;
    if (mode === 'test') return <TestSession items={sessionItems} allItems={entries} onExit={back} onMiss={onMiss} />;
    if (mode === 'type') return <TypeSession items={sessionItems} onExit={back} />;
  }
  if (mode === 'pronunciation')  return <PronunciationDrill allEntries={entries} onExit={() => setMode(null)} />;
  if (mode === 'shadowing')      return <ShadowingMode allEntries={entries} onExit={() => setMode(null)} />;
  if (mode === 'grammar-conv')   return <GrammarSession patterns={patterns} mode="conversation" onExit={() => setMode(null)} />;

  if (mode) {
    return <SessionSetup mode={mode} entries={entries} onStart={(items) => setSessionItems(items)} onBack={() => setMode(null)} />;
  }

  return (
    <>
      <PageHeader title="Practice" subtitle="Choose how you want to study" />

      {/* Row 1: SRS (featured, 2-wide) + Match */}
      <div className="ks-practice-grid">
        <button className="ks-mode-card ks-mode-featured" style={{ gridColumn: 'span 2' }} onClick={() => setMode('srs')}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 24 }}>
            <div style={{ flex: 1 }}>
              <span className="mode-tag">Spaced repetition · {dueCount} due now</span>
              <div className="title">SRS Flashcards</div>
              <div className="desc">Items due today only. SM-2 adjusts intervals based on what you know and what you miss.</div>
            </div>
            <img src="/gamepad.png" alt="" aria-hidden="true" className="ks-srs-card-img" style={{ width: 140, height: 140, objectFit: 'contain', flexShrink: 0 }} />
          </div>
        </button>
        <button className="ks-mode-card" onClick={() => setMode('match')}>
          <span className="mode-tag">Recognition</span>
          <div className="title">Match</div>
          <div className="desc">Pair {language} with English. Timed.</div>
          <div className="meta">6 pairs per round</div>
        </button>
        <button className="ks-mode-card" onClick={() => setMode('review')}>
          <span className="mode-tag">Free drill</span>
          <div className="title">Free Flashcards</div>
          <div className="desc">Drill any items you choose. No SRS state changes.</div>
        </button>
        <button className="ks-mode-card" onClick={() => setMode('test')}>
          <span className="mode-tag">Graded</span>
          <div className="title">Test</div>
          <div className="desc">Multiple choice, type-the-answer, true/false.</div>
          <div className="meta">scored at end</div>
        </button>
        <button className="ks-mode-card" onClick={() => setMode('type')}>
          <span className="mode-tag">Production</span>
          <div className="title">Write</div>
          <div className="desc">See the translation. Type the target-language word.</div>
          <div className="meta">no hints</div>
        </button>
      </div>

      {/* Row 2: Audio + Grammar modes */}
      <div className="ks-practice-grid-2">
        <button className="ks-mode-card" onClick={() => setMode('pronunciation')}>
          <span className="mode-tag">Speech · Chrome only</span>
          <div className="title">Pronunciation</div>
          <div className="desc">See a word, hear it, speak it. Chrome speech recognition scores you.</div>
        </button>
        <button className="ks-mode-card" onClick={() => setMode('shadowing')}>
          <span className="mode-tag">Listening</span>
          <div className="title">Shadowing</div>
          <div className="desc">Listen to a sentence, repeat it out loud. Speed control included.</div>
          <div className="meta">phrases & sentences</div>
        </button>
        <button className="ks-mode-card" onClick={() => setMode('grammar-conv')}>
          <span className="mode-tag">Grammar</span>
          <div className="title">Complete the Conversation</div>
          <div className="desc">Read a dialogue context and choose how it ends. Uses your grammar notes.</div>
          <div className="meta">{patterns.filter(p => (p.conversation || []).length >= 2).length} conversations available</div>
        </button>
      </div>
    </>
  );
}
