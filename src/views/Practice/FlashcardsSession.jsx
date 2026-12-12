import React, { useState, useEffect, useRef, useMemo } from 'react';
import SpeakButton from '../../components/SpeakButton';
import SessionTop from './SessionTop';
import { applySM2, extraNewWords, reviewAheadQueue } from '../../lib/srs';
import { speak, isSpeechAvailable } from '../../lib/audio';
import { recordReview } from '../../lib/reviewLog';
import { todayKey, dayKey, disambiguationHint, computeStreak } from '../../lib/utils';
import { useMeta } from '../../hooks/useMeta';
import { FORMALITY_SHORT } from '../../constants';
import { useLanguage } from '../../contexts/LanguageContext';

// Answers say how well you knew the card, in plain words; each button also says when the card comes back.
const GRADES = [
  { q: 1, key: '1', label: 'Didn’t know', tone: 'again' },
  { q: 3, key: '2', label: 'Hard to recall', tone: 'hard' },
  { q: 5, key: '3', label: 'Knew it', tone: 'good' },
];
const LABEL = { 1: 'Didn’t know', 3: 'Hard', 5: 'Knew it' };

export default function FlashcardsSession({ items, mode, onUpdate, onExit, onMore, allEntries = [] }) {
  const [idx, setIdx] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [direction, setDirection] = useState('kr_to_en');
  const [queue, setQueue] = useState(items);
  const [startedAt] = useState(Date.now());
  // Every answer of this session, for the summary at the end.
  const answers = useRef([]);

  const { autoplayAudio, setAutoplayAudio, meta } = useMeta();
  const { language } = useLanguage();

  const current = queue[idx];
  const gradeRef = useRef(null);

  const ambiguousHangul = useMemo(() => {
    const counts = new Map();
    allEntries.filter(e => e.type === 'word').forEach(e => counts.set(e.hangul, (counts.get(e.hangul) || 0) + 1));
    return new Set([...counts.entries()].filter(([, c]) => c > 1).map(([h]) => h));
  }, [allEntries]);

  // Auto-play: the Korean is spoken when it first shows — on the front (Korean → English) or after the flip
  // (English → Korean, so the audio doesn't give the answer away). A short delay lets the browser finish
  // cancelling the previous word; speaking straight after a cancel is sometimes dropped.
  const canSpeak = isSpeechAvailable();
  useEffect(() => {
    if (!autoplayAudio || !current) return undefined;
    const show = direction === 'kr_to_en' ? !revealed : revealed;
    if (!show) return undefined;
    const t = setTimeout(() => speak(current.hangul), 220);
    return () => clearTimeout(t);
  }, [idx, revealed, direction, autoplayAudio]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const onKey = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return;
      if (!current) return;
      if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); setRevealed(r => !r); }
      // e.code is the physical key, so P works with a Russian or Korean keyboard layout too
      if (e.code === 'KeyP' && !e.metaKey && !e.ctrlKey && !e.altKey) speak(current.hangul);
      if (revealed) {
        const g = GRADES.find(x => x.key === e.key);
        if (g) gradeRef.current(g.q);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [revealed, current]);

  const title = mode === 'srs' ? 'Daily review' : 'Free practice';

  if (idx >= queue.length) {
    return <SessionDone mode={mode} title={title} answers={answers.current} total={items.length} startedAt={startedAt} allEntries={allEntries} meta={meta} onExit={onExit} onMore={onMore} />;
  }

  const examples = allEntries.filter(e => e.parent_id === current.id && e.subtype === 'sentence').slice(0, 2);
  const kind = current.type === 'child' ? current.subtype : (current.part_of_speech || 'word');
  // Phrases, sentences and verb forms are shown with the word they belong to, so a meaning like
  // "polite past" reads as "polite past of 먹다 · to eat".
  const parent = current.type === 'child' ? allEntries.find(e => e.id === current.parent_id) : null;

  // When the card comes back for each answer, computed with the same SM-2 step as grading.
  const comesBack = (q) => {
    if (q < 3) return 'Again in this session';
    if (mode !== 'srs') return 'Next card';
    const days = applySM2(current, q).srs_interval_days;
    if (days <= 0) return 'Again today';
    if (days === 1) return 'Tomorrow';
    return `In ${days} days`;
  };

  const grade = (q) => {
    answers.current.push({ entry: current, q, back: comesBack(q) });
    if (mode === 'srs') {
      const updated = applySM2(current, q);
      const wasNew = current.status === 'new';
      recordReview(allEntries, current).catch(err => console.warn('[reviewLog]', err));
      onUpdate(current.id, wasNew ? { ...updated, first_reviewed: todayKey() } : updated);
    }
    // A card you didn't know comes back at the end of this session (in the daily review too, with its new schedule).
    if ((mode === 'review' || mode === 'srs') && q < 3) setQueue(qu => [...qu, mode === 'srs' ? applySM2(current, q) : current]);
    setRevealed(false);
    setIdx(i => i + 1);
  };
  // The keyboard handler reads the latest grade() through this ref. It must be assigned after
  // grade is declared; assigning it earlier throws on every render and crashes the session.
  gradeRef.current = grade;

  const front = direction === 'kr_to_en'
    ? <div className="ks-kr ks-pr-word" style={{ fontSize: `min(${Math.max(30, Math.min(96, Math.floor(560 / Math.max(2, [...current.hangul].length))))}px, ${Math.floor(70 / Math.max(2, [...current.hangul].length))}vw)` }}>{current.hangul}</div>
    : <div className="ks-pr-meaning-front">{current.meaning}</div>;

  return (
    <div className="ks-pr-stage">
      <SessionTop title={title} onExit={onExit} done={idx} total={queue.length} />

      <div className="ks-pr-card-wrap">
        {/* Clicking the card flips it both ways; the buttons inside keep their own action. */}
        <article className={`ks-pr-card${revealed ? ' open' : ''}`} onClick={() => setRevealed(r => !r)}
          aria-label={revealed ? 'Card, answer shown. Click to hide the answer' : 'Card. Click to show the answer'}>
          <div className="ks-pr-card-top">
            <span className="ks-td-tag">{kind}{current.status === 'new' ? ' · new' : mode === 'srs' ? ' · review' : ''}</span>
            <span className="ks-pr-speak" onClick={e => e.stopPropagation()}><SpeakButton text={current.hangul} /></span>
          </div>
          <div className="ks-pr-card-body">
            {front}
            {direction === 'en_to_kr' && parent && !revealed && <div className="ks-pr-parent">{kind} of <span className="ks-kr">{parent.hangul}</span></div>}
            {ambiguousHangul.has(current.hangul) && disambiguationHint(current) && <div className="ks-pr-hint">{disambiguationHint(current)}</div>}
            {revealed && (
              <>
                <div className="ks-pr-rule" />
                {direction === 'kr_to_en'
                  ? <div className="ks-pr-answer">{current.meaning}</div>
                  : <div className="ks-kr ks-pr-answer ks-pr-answer-kr">{current.hangul}</div>}
                {parent && (
                  <div className="ks-pr-parent">
                    {current.subtype === 'conjugation' ? 'of' : 'with'} <span className="ks-kr">{parent.hangul}</span>{parent.meaning ? ` · ${parent.meaning}` : ''}
                  </div>
                )}
                <div className="ks-pr-meta">
                  {current.formality && <span className="ks-td-tag">{FORMALITY_SHORT(current.formality)}</span>}
                </div>
                {current.notes && <div className="ks-pr-notes">{current.notes}</div>}
              </>
            )}
          </div>
          {revealed && examples.length > 0 && (
            <div className="ks-pr-examples">
              {examples.map(s => (
                <div key={s.id} className="ks-pr-ex"><div className="ks-kr">{s.hangul}</div><div>{s.meaning}</div></div>
              ))}
            </div>
          )}
          {!revealed && <button className="ks-pr-reveal" onClick={e => { e.stopPropagation(); setRevealed(true); }}>Show answer</button>}
        </article>

        {revealed && (<>
          <div className="ks-td-lbl ks-pr-grades-q">How did it go?</div>
          <div className="ks-pr-grades">
            {GRADES.map(g => (
              <button key={g.q} className={`ks-pr-grade ${g.tone}`} onClick={() => grade(g.q)}>
                <span><b><i className={`ks-pr-gdot ${g.tone}`} aria-hidden="true" />{g.label}</b><small>{comesBack(g.q)}</small></span>
                <kbd>{g.key}</kbd>
              </button>
            ))}
          </div>
        </>)}

        <div className="ks-pr-foot">
          <span className="ks-pr-keys">Space to flip · 1 2 3 to answer{canSpeak ? ' · P to play audio' : ''}</span>
          {canSpeak && (
            <button type="button" className={`ks-pr-opt${autoplayAudio ? ' on' : ''}`} aria-pressed={autoplayAudio} onClick={() => setAutoplayAudio(!autoplayAudio)}>
              <span className="ks-pr-switch" aria-hidden="true"><span /></span>Auto-play
            </button>
          )}
          <span className="ks-pr-seg" role="radiogroup" aria-label="Card direction">
            {[['kr_to_en', `${language} → English`], ['en_to_kr', `English → ${language}`]].map(([v, label]) => (
              <button key={v} type="button" role="radio" aria-checked={direction === v} className={direction === v ? 'on' : ''} onClick={() => { setDirection(v); setRevealed(false); }}>{label}</button>
            ))}
          </span>
        </div>
      </div>
    </div>
  );
}

// Session complete (layout B): summary on the left, every answer on the right.
function SessionDone({ mode, title, answers, total, startedAt, allEntries, meta, onExit, onMore }) {
  const [minutes] = useState(() => Math.max(1, Math.round((Date.now() - startedAt) / 60000)));
  const firstTry = answers.filter((a, i) => answers.findIndex(b => b.entry.id === a.entry.id) === i);
  const remembered = firstTry.length ? Math.round(firstTry.filter(a => a.q >= 3).length / firstTry.length * 100) : 0;
  // Free practice ('review') never touches the schedule, so it claims no new words and no return dates.
  const scheduled = mode === 'srs';
  const newLearned = scheduled ? firstTry.filter(a => a.entry.status === 'new' && a.q >= 3).length : 0;
  const streak = computeStreak(allEntries, meta);
  const fresh = useMemo(() => (mode === 'srs' ? extraNewWords(allEntries, 10) : []), [mode, allEntries]);
  const ahead = useMemo(() => (mode === 'srs' ? reviewAheadQueue(allEntries, 20) : []), [mode, allEntries]);
  // Every card answered today (earlier sessions too), plus this session's in case the saved copy lags behind
  const todays = useMemo(() => {
    const today = todayKey();
    const byId = new Map(allEntries.filter(e => e.last_reviewed && dayKey(e.last_reviewed) === today).map(e => [e.id, e]));
    answers.forEach(a => { if (!byId.has(a.entry.id)) byId.set(a.entry.id, allEntries.find(e => e.id === a.entry.id) || a.entry); });
    return [...byId.values()];
  }, [allEntries, answers]);
  const date = new Date().toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'long' });
  const tone = { 1: 'again', 3: 'hard', 5: 'good' };
  // One row per card, where it first came up; a card shown again lists every answer, and the last one sets its return date.
  const rows = [];
  const rowOf = new Map();
  answers.forEach(a => {
    if (!rowOf.has(a.entry.id)) { rowOf.set(a.entry.id, { entry: a.entry, tries: [] }); rows.push(rowOf.get(a.entry.id)); }
    rowOf.get(a.entry.id).tries.push(a);
  });

  return (
    <div className="ks-pr-done">
      <section className="ks-pr-done-left">
        <div className="ks-td-lbl">{title} · {date}</div>
        <h1 className="ks-pr-done-title">{total} of {total} done.<span>{remembered >= 80 ? 'Nice work.' : remembered >= 50 ? 'Good effort.' : 'Keep going.'}</span></h1>
        <div className="ks-pr-stats">
          <div><b>{remembered}%</b><span>remembered</span></div>
          <div><b>{minutes} min</b><span>time</span></div>
          <div><b>{streak} {streak === 1 ? 'day' : 'days'}</b><span>streak</span></div>
          {scheduled
            ? <div><b>+{newLearned}</b><span>new words</span></div>
            : <div><b>{firstTry.length}</b><span>words practised</span></div>}
        </div>
        <div className="ks-pr-done-actions">
          {fresh.length > 0 && <button className="ks-btn-ghost" onClick={() => onMore(fresh.slice(0, 5))}>Learn {Math.min(5, fresh.length)} new {Math.min(5, fresh.length) === 1 ? 'word' : 'words'}</button>}
          {ahead.length > 0 && <button className="ks-btn-ghost" onClick={() => onMore(ahead)}>Review ahead · {ahead.length}</button>}
          {/* Free practice: going over today's words again does not move their schedule */}
          {todays.length > 0 && <button className="ks-btn-ghost" onClick={() => onMore(todays, 'review')}>Review today’s words · {todays.length}</button>}
          <button className="ks-btn" onClick={onExit}>Back to Practice</button>
        </div>
      </section>
      <section className="ks-pr-done-right">
        <div className="ks-td-hd"><h3>Your answers</h3>
          <span className="ks-pr-legend"><span><i className="good" />Knew it</span><span><i className="hard" />Hard</span><span><i className="again" />Didn’t know</span></span>
        </div>
        <div className="ks-pr-answers">
          {rows.map(({ entry, tries }) => {
            const last = tries[tries.length - 1];
            return (
              <div key={entry.id} className="ks-pr-ans">
                <span className="ks-kr ks-pr-ans-k">{entry.hangul}</span>
                <span className="ks-pr-ans-m">{entry.meaning}</span>
                <span className="ks-pr-ans-g">
                  {tries.map((t, j) => (
                    <React.Fragment key={j}>
                      {j > 0 && <span className="ks-pr-ans-then" aria-label="then">→</span>}
                      <span className={j < tries.length - 1 ? 'ks-pr-ans-early' : undefined}><i className={tone[t.q]} />{LABEL[t.q]}</span>
                    </React.Fragment>
                  ))}
                </span>
                <span className="ks-pr-ans-b">{scheduled ? last.back.toLowerCase() : 'schedule unchanged'}</span>
              </div>
            );
          })}
        </div>
        {answers.some(a => a.q === 1) && <div className="ks-td-lbl ks-pr-ans-note">Cards you didn’t know came back later in the session.</div>}
      </section>
    </div>
  );
}
