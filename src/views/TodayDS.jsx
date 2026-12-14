import React, { useMemo } from 'react';
import SpeakButton from '../components/SpeakButton';
import StudyMore from '../components/StudyMore';
import Illustration from '../components/Illustration';
import { isLeech, buildDueQueue, todaysCards } from '../lib/srs';
import { computeStreak, todayKey, dayKey } from '../lib/utils';
import { useMeta } from '../hooks/useMeta';
import { useAuth } from '../contexts/AuthContext';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/database';
import { REVIEW_LOG_KEY, parseReviewLog, countByDay, reviewsOn } from '../lib/reviewLog';

// Today (layout B): everything as tiles on one board. The session hero with its card stack, streak,
// weak words and the phrase of the day on top; Up for today as word tiles and This week (chart + word progress) below.
// On a desktop screen everything fits without scrolling.
const SECONDS_PER_CARD = 20;
const DAY = 86400000;

// Used for the phrase of the day until the learner has phrases of their own.
const FALLBACK_PHRASES = [
  { hangul: '천천히 말해 주세요.', meaning: 'Please speak slowly.' },
  { hangul: '다시 한번 말해 주세요.', meaning: 'Please say that once more.' },
  { hangul: '이거 한국어로 뭐예요?', meaning: 'What is this in Korean?' },
  { hangul: '오늘도 화이팅!', meaning: 'You can do it today too!' },
];

const STATUSES = [
  ['mastered', 'Learned', 'var(--t-data-hi)'],
  ['reviewing', 'Reviewing', 'var(--t-data)'],
  ['learning', 'Learning', 'color-mix(in srgb, var(--t-data) 45%, var(--t-surface))'],
  ['new', 'New', 'var(--t-line)'],
];

const Icon = ({ d, size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>
);
const FLAME = <path d="M12 2c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5.5 1.5 1.5 2.5 3 2.5-1-2.5-1-5.5 0-8z" />;
const ARROW = <><line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" /></>;

// Morning 5–11, afternoon 12–17, evening from 18 until the early hours.
function greeting() {
  const h = new Date().getHours();
  if (h >= 5 && h < 12) return 'Good morning';
  if (h >= 12 && h < 18) return 'Good afternoon';
  return 'Good evening';
}

// Same pick for the whole day: a simple hash of the date chooses the phrase.
function phraseOfTheDay(entries) {
  const pool = entries.filter(e => e.type === 'child' && (e.subtype === 'phrase' || e.subtype === 'sentence') && e.meaning);
  const list = pool.length ? pool : FALLBACK_PHRASES;
  const seed = [...todayKey()].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 100003, 7);
  return list[seed % list.length];
}

export default function Today({ entries, meta, setView, onLaunch, displayName, onAddWords, onOpenTodayWords }) {
  const { newPerDay } = useMeta();
  const { user } = useAuth();

  const today = todayKey();
  const dueQueue = useMemo(() => buildDueQueue(entries, newPerDay), [entries, newPerDay]);
  // Up for today: cards still left first, then the ones done today (most recent first). Stays filled after the session.
  const todaySet = useMemo(() => {
    const t = todaysCards(entries, newPerDay);
    const done = [...t.done].sort((a, b) => new Date(b.last_reviewed) - new Date(a.last_reviewed));
    return { left: t.left, done, all: [...t.left, ...done], doneIds: new Set(done.map(e => e.id)) };
  }, [entries, newPerDay]);
  const reviewCount = dueQueue.filter(e => e.status !== 'new').length;
  const newCount = dueQueue.length - reviewCount;
  const streak = useMemo(() => computeStreak(entries, meta), [entries, meta]);
  const leeches = useMemo(() => entries.filter(isLeech).sort((a, b) => (b.miss_count || 0) - (a.miss_count || 0)).slice(0, 6), [entries]);
  const words = useMemo(() => entries.filter(e => e.type === 'word'), [entries]);
  const byStatus = useMemo(() => Object.fromEntries(STATUSES.map(([s]) => [s, words.filter(w => w.status === s).length])), [words]);
  const phrase = useMemo(() => phraseOfTheDay(entries), [entries]);

  // Last seven days: different cards reviewed on that day (from the review log, so a day keeps its count
  // when its cards are reviewed again later), and whether the learner was active.
  const logRow = useLiveQuery(() => db.meta.get(REVIEW_LOG_KEY), []);
  const week = useMemo(() => {
    const active = new Set(meta?.activity_dates || []);
    const log = parseReviewLog(logRow?.value);
    const counts = countByDay(entries);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(Date.now() - (6 - i) * DAY);
      const key = dayKey(d);
      return {
        key, label: d.toLocaleDateString('en-US', { weekday: 'short' }),
        n: reviewsOn(log, counts, key),
        active: active.has(key), today: key === today,
      };
    });
  }, [entries, meta, today, logRow]);
  const weekTotal = week.reduce((s, d) => s + d.n, 0);
  const weekMax = Math.max(1, ...week.map(d => d.n));

  const minutes = Math.max(1, Math.round((dueQueue.length * SECONDS_PER_CARD) / 60));
  const dateStr = new Date().toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'long' });
  const name = displayName || (user?.name || '').split(' ')[0];
  const launch = (mode, items) => { onLaunch?.({ mode, items }); setView('practice'); };
  const [first, second, third] = dueQueue;

  const head = (
    <header className="ks-td-head">
      <h1 className="ks-td-title">
        {greeting()}{name ? `, ${name}` : ''}.
        <span>{dueQueue.length ? `${dueQueue.length} ${dueQueue.length === 1 ? 'card is' : 'cards are'} ready for today.` : words.length ? 'All done for today.' : 'Let’s add your first words.'}</span>
      </h1>
      <div className="ks-td-util">
        <button className="ks-btn-ghost" onClick={onAddWords}>Add words</button>
      </div>
    </header>
  );

  if (!words.length) {
    return (
      <div className="ks-td empty">
        {head}
        <section className="ks-td-hero ks-dots">
          <div className="ks-td-hp">
            <span className="ks-td-lbl">{dateStr}</span>
            <div className="ks-td-big">Start here</div>
            <div className="ks-td-ds">Your daily session appears once you have words to learn. Add a few, or open a textbook in Library.</div>
            <div className="ks-td-hb-row">
              <button className="ks-td-hb primary" onClick={onAddWords}>Add words <Icon d={ARROW} size={16} /></button>
              <button className="ks-td-hb light" onClick={() => setView('library')}>Open Library</button>
            </div>
          </div>
        </section>
      </div>
    );
  }

  const weekAvg = weekTotal / 7;
  const activeDays = week.filter(d => d.active || d.n > 0).length;
  const learnedPct = words.length ? Math.round(byStatus.mastered / words.length * 100) : 0;
  const tiles = todaySet.all.slice(0, 4);

  return (
    <div className="ks-td">
      {head}
      <div className="ks-td-board">
        <section className="ks-td-hero ks-dots">
          <div className="ks-td-hp">
            <span className="ks-td-lbl">Today’s session · {dateStr}</span>
            {dueQueue.length ? (
              <>
                <div className="ks-td-big">{dueQueue.length} {dueQueue.length === 1 ? 'card' : 'cards'}</div>
                <div className="ks-td-ds">About {minutes} {minutes === 1 ? 'minute' : 'minutes'}. Reviews first, then new words.</div>
                <div className="ks-td-comp" aria-hidden="true">
                  {reviewCount > 0 && <i style={{ flex: reviewCount, background: 'var(--t-hero-ink)' }} />}
                  {newCount > 0 && <i style={{ flex: newCount, background: 'var(--t-bar2)' }} />}
                </div>
                <div className="ks-td-leg">
                  <span><i style={{ background: 'var(--t-hero-ink)' }} />{reviewCount} to review</span>
                  <span><i style={{ background: 'var(--t-bar2)' }} />{newCount} new</span>
                </div>
                <div className="ks-td-hb-row">
                  <button className="ks-td-hb primary" onClick={() => launch('srs', dueQueue)}>Start session <Icon d={ARROW} size={16} /></button>
                  <button className="ks-td-hb light" onClick={() => launch('choose', dueQueue)}>Choose words</button>
                </div>
              </>
            ) : (
              <>
                <div className="ks-td-big">Done</div>
                <div className="ks-td-ds">Nothing is due. You can study more, or come back tomorrow.</div>
                <div className="ks-td-hb-row"><StudyMore entries={entries} onStart={(items, mode) => launch(mode || 'srs', items)} align="start" /></div>
              </>
            )}
          </div>
          {first ? (
            <div className="ks-td-stack" aria-hidden="true">
              {third && <div className="ks-td-cs c3"><span className="ks-kr ks-td-cs-sm">{third.hangul}</span></div>}
              {second && <div className="ks-td-cs c2" />}
              <div className="ks-td-cs c1">
                <div className="ks-td-cs-top"><span className="ks-td-cs-tag">1 of {dueQueue.length}</span></div>
                <div className="ks-kr ks-td-cs-w" style={{ fontSize: Math.max(24, Math.min(50, Math.floor(190 / [...first.hangul].length))) }}>{first.hangul}</div>
                <div className="ks-td-cs-r">{first.meaning}</div>
              </div>
            </div>
          ) : <Illustration name="relaxed" size={200} className="ks-td-art" />}
        </section>

        <section className="ks-td-streak">
          <div className="ks-td-hd"><span className="ks-td-lbl">Day streak</span><span className="ks-td-flame"><Icon d={FLAME} /></span></div>
          <div className="ks-td-streak-n">{streak} {streak === 1 ? 'day' : 'days'}</div>
          <div className="ks-td-days">{week.map(d => <span key={d.key} className={d.today ? 't' : d.active ? 'on' : ''} title={d.label}>{d.label[0]}</span>)}</div>
        </section>

        <section className="ks-card ks-td-card ks-td-weak">
          <div className="ks-td-hd"><h3>Needs attention</h3>{leeches.length > 0 && <span className="ks-td-tag warn">{leeches.length}</span>}</div>
          <div className="ks-td-rows">
            {leeches.length === 0 && <div className="ks-td-empty">No trouble words right now.</div>}
            {leeches.map(e => (
              <div key={e.id} className="ks-td-weak-row">
                <span className="ks-kr">{e.hangul}</span><span className="ks-td-row-m">{e.meaning}</span><span className="ks-td-miss">missed {e.miss_count}×</span>
              </div>
            ))}
          </div>
          {leeches.length > 0 && <button className="ks-btn-ghost ks-td-wide" onClick={() => launch('review', leeches)}>Drill weak words</button>}
        </section>

        <section className="ks-td-phrase ks-dots">
          <div className="ks-td-glass">
            <div className="ks-td-lbl">Phrase of the day</div>
            <div className="ks-kr ks-td-phrase-k">{phrase.hangul}</div>
            <div className="ks-td-phrase-e">{phrase.meaning}</div>
            <div className="ks-td-phrase-foot"><span>Say it aloud</span><SpeakButton text={phrase.hangul} /></div>
          </div>
        </section>

        <section className="ks-card ks-td-card ks-td-upnext">
          <div className="ks-td-hd">
            <h3>Up for today{todaySet.all.length > 0 && <span className="ks-td-upn">{todaySet.done.length} / {todaySet.all.length} done</span>}</h3>
            <button className="ks-td-link" onClick={() => (todaySet.all.length ? onOpenTodayWords?.() : setView('vocab'))}>
              {todaySet.all.length ? `All ${todaySet.all.length} ${todaySet.all.length === 1 ? 'card' : 'cards'}` : 'All words'}
            </button>
          </div>
          {tiles.length === 0 ? <div className="ks-td-empty">No cards for today yet.</div> : (
            <div className="ks-td-tiles">
              {tiles.map(e => {
                const done = todaySet.doneIds.has(e.id);
                return (
                  <div key={e.id} className={`ks-td-tile${done ? ' done' : ''}`}>
                    <div className="ks-td-hd">
                      <span className={`ks-td-tag${done ? ' done' : e.status === 'new' ? ' new' : ''}`}>
                        {done ? <><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>Done</> : e.status === 'new' ? 'New' : 'Review'}
                      </span>
                      <SpeakButton text={e.hangul} />
                    </div>
                    <span className="ks-kr ks-td-tile-w" style={{ fontSize: Math.max(17, Math.min(26, Math.floor(98 / [...e.hangul].length))) }}>{e.hangul}</span>
                    <span className="ks-td-tile-m">{e.meaning}</span>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="ks-card ks-td-card ks-td-week">
          <div className="ks-td-chart">
            <div className="ks-td-hd"><h3>This week</h3><span className="ks-td-lbl">{weekTotal} cards <span className="nw"><span className="ks-td-avgkey" aria-hidden="true" />avg {weekAvg < 10 ? weekAvg.toFixed(1).replace(/\.0$/, '') : Math.round(weekAvg)} a day</span></span></div>
            <div className="ks-td-bars" role="img" aria-label={`Cards reviewed in the last 7 days: ${week.map(d => `${d.label} ${d.n}`).join(', ')}`}>
              {weekAvg > 0 && <div className="ks-td-avg" style={{ '--f': weekAvg / weekMax }} />}
              {week.map(d => (
                <div key={d.key} className={`ks-td-bar${d.today ? ' t' : ''}`} title={`${d.label}: ${d.n} ${d.n === 1 ? 'card' : 'cards'}`}>
                  <b className={d.today || (d.n === weekMax && d.n > 0) ? '' : 'quiet'}>{d.n}</b>
                  <span className="col"><span style={{ height: d.n ? `${Math.max(4, d.n / weekMax * 100)}%` : 0 }} /></span>
                  <em>{d.label}</em>
                </div>
              ))}
            </div>
          </div>
          <div className="ks-td-stats">
            <div>
              <span className="ks-td-lbl">Learned</span>
              <b>{learnedPct}%</b>
              <span className="ks-td-sub">{byStatus.mastered} of {words.length} words</span>
              <div className="ks-td-pbar" aria-hidden="true">{STATUSES.map(([st, , c]) => byStatus[st] > 0 && <i key={st} style={{ flex: byStatus[st], background: c }} />)}</div>
              <div className="ks-td-pleg">{STATUSES.map(([st, label, c]) => <span key={st}><i style={{ background: c }} />{label} {byStatus[st]}</span>)}</div>
            </div>
            <div>
              <span className="ks-td-lbl">Active days</span>
              <b>{activeDays}<small> / 7</small></b>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
