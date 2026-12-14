import React, { useEffect, useMemo, useRef, useState } from 'react';
import SpeakButton from '../../components/SpeakButton';
import { AddWordModal, EditWordModal } from '../Vocabulary/WordModals';
import { extractYouTubeId } from './YouTubePlayer';
import { offsetForLyric, videoStart, matchLine, nudgeAt, resetTiming, hasTimingFix } from './songTiming';
import SyncedYouTube from './SyncedYouTube';
import ExtractVocabModal from './ExtractVocabModal';
import LineExplainModal from './LineExplainModal';
import PasteTranslationDialog, { needsTranslation } from './PasteTranslationDialog';
import { useAISettings } from '../../hooks/useAISettings';
import { useLanguage } from '../../contexts/LanguageContext';
import { extractVocabFromLyrics, translateLyrics, explainLyricLine } from '../../lib/ai';
import { createEntry } from '../../lib/srs';
import { db } from '../../db/database';

// Sing-along view (Songs B): player bar, the full lyrics with a translation under every line,
// the current line large and highlighted, and the words saved from this song on the right.
const Icon = ({ children, size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
);
const PLAY = <path d="M8 5v14l11-7z" fill="currentColor" stroke="none" />;
const PAUSE = <><rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor" stroke="none" /><rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor" stroke="none" /></>;
const PREV = <path d="m15 6-6 6 6 6" />;
const NEXT = <path d="m9 6 6 6-6 6" />;
const SPARK = <path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M5.6 18.4l2.8-2.8M15.6 8.4l2.8-2.8" />;
const PEN = <path d="M4 20h4L19 9l-4-4L4 16z" />;

// 72.4 → "1:12"
const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const readPref = (key, fallback) => { try { const v = localStorage.getItem(key); return v === null ? fallback : v === '1'; } catch { return fallback; } };
const writePref = (key, on) => { try { localStorage.setItem(key, on ? '1' : '0'); } catch { /* storage unavailable */ } };
const RATES = [0.5, 0.75, 1];
const readRate = () => { try { const r = Number(localStorage.getItem('nexo_song_rate')); return RATES.includes(r) ? r : 1; } catch { return 1; } };
const writeRate = (r) => { try { localStorage.setItem('nexo_song_rate', String(r)); } catch { /* storage unavailable */ } };

// YouTube player error codes (IFrame API onError) → what to tell the learner.
// [title, one short line, can a retry help]. The overlay sits on a small player, so the text stays short.
// 101/150: the owner allows playing only on YouTube (owners can change this at any time). YouTube gives the same
// code for a link to no video. A retry won't help; another upload of the song (lyric video, audio) usually plays.
const VIDEO_ERRORS = {
  2: ['This link is broken', 'Check it in Edit lyrics.', false],
  5: ['The video could not play', 'The browser could not play it.', true],
  100: ['This video is gone', 'It was removed or made private.', false],
  101: ['YouTube won’t play it here', 'The owner allows it only on YouTube, or the link is wrong.', false],
  150: ['YouTube won’t play it here', 'The owner allows it only on YouTube, or the link is wrong.', false],
  153: ['YouTube refused to play it', 'Try again in a moment.', true],
};

export default function SongView({ song, onSave, onEdit, onBack, onDelete, onSaveWord, flash, topLevel = [] }) {
  const { apiKey, provider } = useAISettings();
  const { language } = useLanguage();
  const lines = song.lines || [];
  // The saved line may point at a section label (older songs); then the next lyric line is current.
  const [current, setCurrent] = useState(() => {
    let i = song.progressLine ?? -1;
    while (i >= 0 && i < lines.length && lines[i].isSection) i++;
    return i < lines.length ? i : -1;
  });
  const [showTr, setShowTr] = useState(() => readPref('nexo_song_translations', true));
  const [follow, setFollow] = useState(() => readPref('nexo_song_follow', true));
  const [playerOpen, setPlayerOpen] = useState(false);
  const [videoError, setVideoError] = useState(null); // YouTube error code, shown over the black player
  const [playerKey, setPlayerKey] = useState(0);      // bumped by "Try again" to load the player afresh
  const [selection, setSelection] = useState('');
  const [wordModal, setWordModal] = useState(null); // { prefill } to add, { word } to edit
  const [extract, setExtract] = useState({ loading: false, error: '', open: false, candidates: [] });
  const [explain, setExplain] = useState(null); // { i, loading, error, data } while "Explain this line" is open
  const lyricsRef = useRef(null);
  const lineRefs = useRef({});
  const playerRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [rate, setRate] = useState(readRate); // playback speed, slower to sing along
  const [matching, setMatching] = useState(false); // waiting for a click on the line heard right now
  const [syncing, setSyncing] = useState(false); // tapping out line start times while the song plays
  const [timed, setTimed] = useState(() => (song.lines || []).map(l => l.time)); // start time (s) per line while syncing

  const words = song.words || [];
  const ytId = extractYouTubeId(song.youtube_url);
  const lyricIdx = useMemo(() => lines.map((l, i) => (l.isSection ? null : i)).filter(i => i !== null), [lines]);
  const total = lyricIdx.length;
  const pos = current >= 0 ? lyricIdx.indexOf(current) + 1 : 0;
  // Lines with a start time, in order; following needs at least two.
  const times = useMemo(() => lyricIdx.filter(i => Number.isFinite(lines[i].time)).map(i => [i, lines[i].time]), [lyricIdx, lines]);
  const canFollow = times.length >= 2;

  // Follow the song: while the video plays, the current line is the last one that has started.
  const onTime = (t) => {
    if (!follow || syncing || !canFollow) return;
    let at = -1;
    // Each line's start moved onto the video's clock (songTiming.js: the lyrics' timing shifted to match this video).
    for (const [i, start] of times) { if (videoStart(song, start) <= t + 0.15) at = i; else break; }
    if (at >= 0 && at !== current) setCurrent(at);
  };
  // Progress is saved when playback pauses, not on every line (each save syncs to the account).
  const onPlaying = (p) => {
    setPlaying(p);
    if (!p && current !== song.progressLine && !syncing) onSave({ ...song, progressLine: current });
  };

  // Sync mode: Space (or "Now") stamps the current playback time on the next untimed line.
  const startSync = () => {
    setTimed(lines.map(() => undefined));
    setSyncing(true);
    setCurrent(lyricIdx[0] ?? -1);
    if (!playerOpen) setPlayerOpen(true); else playerRef.current?.seekTo(0);
  };
  const stamp = () => {
    const t = playerRef.current?.time() ?? 0;
    const at = lyricIdx.indexOf(current);
    if (at < 0) return;
    setTimed(prev => { const n = [...prev]; n[current] = Math.round(t * 100) / 100; return n; });
    const next = lyricIdx[at + 1];
    if (next !== undefined) setCurrent(next); else finishSync(true);
  };
  const finishSync = (includeLast = false) => {
    setSyncing(false);
    setTimed(prev => {
      const n = [...prev];
      if (includeLast && current >= 0 && n[current] === undefined) n[current] = Math.round((playerRef.current?.time() ?? 0) * 100) / 100;
      // Times tapped against this video need no shift.
      onSave({ ...resetTiming(song), lines: lines.map((l, i) => (n[i] === undefined ? (({ time, ...rest }) => rest)(l) : { ...l, time: n[i] })) });
      flash('Line timing saved. Follow the song now moves with the video.', 'success');
      return n;
    });
  };
  // Fine-tunes the shift in force at the current line (a video with an intro starts the singing later than the lyrics say).
  const nudge = (d) => onSave(nudgeAt(song, lines[current]?.time ?? 0, d));
  // "Match timing": the clicked line is the one heard now, so its start = the video's current time, from here on.
  const matchHere = (i) => {
    setMatching(false);
    const t = playerRef.current?.time();
    if (!Number.isFinite(lines[i]?.time) || !Number.isFinite(t)) { flash('This line has no start time. Use Re-sync lines.', 'error'); return; }
    setCurrent(i);
    onSave({ ...matchLine(song, lines[i].time, t), progressLine: i });
    flash('Timing matched from this line on.', 'success');
  };
  const shownOffset = offsetForLyric(song, lines[current]?.time ?? 0);
  const cancelSync = () => { setSyncing(false); setTimed(lines.map(l => l.time)); };

  // The current line is saved with the song, so the next visit opens where you stopped.
  // Moving to a timed line while the video is open also moves the video there, so Follow doesn't jump back.
  const goTo = (i) => {
    setCurrent(i);
    if (playerOpen && Number.isFinite(lines[i]?.time)) playerRef.current?.seekTo(Math.max(0, videoStart(song, lines[i].time)));
    if (i !== song.progressLine) onSave({ ...song, progressLine: i });
  };
  // The big button: opens the video the first time, then plays / pauses it (never closes it).
  const playPause = () => {
    if (!playerOpen) { setPlayerOpen(true); return; }
    if (playing) playerRef.current?.pause(); else playerRef.current?.play();
  };
  const step = (dir) => {
    const at = lyricIdx.indexOf(current);
    const next = at < 0 ? (dir > 0 ? lyricIdx[0] : undefined) : lyricIdx[at + dir];
    if (next !== undefined) goTo(next);
  };

  // Follow the song: keep the current line in the middle of the lyrics column.
  useEffect(() => {
    const box = lyricsRef.current, el = lineRefs.current[current];
    if (!follow || !box || !el) return;
    box.scrollTo({ top: el.offsetTop - box.clientHeight / 2 + el.offsetHeight / 2, behavior: 'smooth' });
  }, [current, follow]);

  // Arrow keys (or J / K) move between lines, unless you are typing somewhere. While syncing, Space stamps a line.
  useEffect(() => {
    const onKey = (e) => {
      if (wordModal || extract.open || explain || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) return;
      if (syncing && (e.key === ' ' || e.code === 'Space')) { e.preventDefault(); stamp(); return; }
      if (syncing && e.key === 'Escape') { cancelSync(); return; }
      if (!syncing && ytId && (e.key === ' ' || e.code === 'Space')) { e.preventDefault(); document.activeElement?.blur?.(); playPause(); return; }
      if (e.metaKey || e.ctrlKey || e.altKey) return; // leave browser shortcuts such as Cmd+J alone
      // e.code is the physical key, so J / K work with any keyboard layout
      if (e.key === 'ArrowDown' || e.code === 'KeyJ') { e.preventDefault(); step(1); }
      if (e.key === 'ArrowUp' || e.code === 'KeyK') { e.preventDefault(); step(-1); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // A word selected in the lyrics becomes the "Add … to Words" button.
  useEffect(() => {
    const onSel = () => {
      const sel = window.getSelection();
      const text = sel?.toString().trim() || '';
      const inside = sel?.anchorNode && lyricsRef.current?.contains(sel.anchorNode);
      setSelection(inside && text.length <= 40 ? text : '');
    };
    document.addEventListener('selectionchange', onSel);
    return () => document.removeEventListener('selectionchange', onSel);
  }, []);

  // "Explain this line": AI's breakdown, kept on the line so it opens instantly next time.
  const explainLine = async (i, fresh = false) => {
    const line = lines[i];
    if (!line) return;
    if (line.explain && !fresh) { setExplain({ i, data: line.explain }); return; }
    if (!apiKey) { setExplain({ i, error: 'Explanations come from AI. Add a free key in Settings → AI Settings, then try again.' }); return; }
    setExplain({ i, loading: true });
    const near = (from, to) => lines.slice(Math.max(0, from), Math.max(0, to)).filter(l => !l.isSection && l.korean).map(l => l.korean);
    try {
      const data = await explainLyricLine(provider, apiKey, language, line.korean, {
        title: song.title, artist: song.artist, before: near(i - 3, i), after: near(i + 1, i + 4), english: line.english || '',
      });
      setExplain(x => (x?.i === i ? { i, data } : x));
      onSave({ ...song, lines: lines.map((l, k) => (k === i ? { ...l, explain: data } : l)) });
    } catch (e) {
      setExplain(x => (x?.i === i ? { i, error: `AI could not explain this line: ${e.message || 'try again'}` } : x));
    }
  };

  const toggleTr = () => setShowTr(v => { writePref('nexo_song_translations', !v); return !v; });
  const toggleFollow = () => setFollow(v => { writePref('nexo_song_follow', !v); return !v; });

  const keepWord = (w) => ({ id: w.id, hangul: w.hangul, meaning: w.meaning, part_of_speech: w.part_of_speech || '' });
  // Every word saved from a song carries the song's title as a tag, so Words and Practice can filter by song.
  const songTag = (song.title || '').trim();
  const withSongTag = (w) => (!songTag || (w.tags || []).includes(songTag) ? w : { ...w, tags: [...(w.tags || []), songTag] });
  const saveWord = (word0, children) => {
    const word = withSongTag(word0);
    onSaveWord(word, children);
    const exists = words.some(w => w.id === word.id);
    onSave({ ...song, progressLine: current, words: exists ? words.map(w => (w.id === word.id ? keepWord(word) : w)) : [...words, keepWord(word)] });
    flash(`${exists ? 'Updated' : 'Added'} "${word.hangul}"`, 'success');
    setWordModal(null);
    window.getSelection()?.removeAllRanges();
  };

  // The song keeps only a short copy of each saved word; editing must start from the full entry
  // (status, schedule, tags, notes, children), otherwise saving would overwrite them.
  const editWord = async (stub) => {
    const word = await db.entries.get(stub.id);
    if (!word) { setWordModal({ prefill: stub.hangul }); return; }
    const children = await db.entries.where('parent_id').equals(stub.id).toArray();
    setWordModal({ word, children });
  };

  // Lyric lines without an English line get one from AI (needs a key in Settings).
  // Only lines with Korean need a translation; English lines are shown as they are.
  const untranslated = lyricIdx.filter(i => needsTranslation(lines[i]) && !lines[i].english?.trim());
  const [tr, setTr] = useState({ busy: false, error: '' });
  const [findOpen, setFindOpen] = useState(false);
  const [pasteOpen, setPasteOpen] = useState(false);
  // Search links for human translations; opened in a new tab, nothing is fetched by Nexo.
  const q = encodeURIComponent(`${song.artist || ''} ${song.title || ''}`.trim());
  const SITES = [
    ['Color Coded Lyrics', `https://colorcodedlyrics.com/?s=${q}`],
    ['Genius', `https://genius.com/search?q=${q}%20english%20translation`],
    ['LyricsTranslate', `https://www.google.com/search?q=site%3Alyricstranslate.com+${q}`],
  ];
  const applyTranslation = (byIdx) => {
    onSave({ ...song, lines: lines.map((l, i) => (i in byIdx ? { ...l, english: byIdx[i] } : l)) });
    if (!showTr) toggleTr();
    setPasteOpen(false);
    flash('Translation added', 'success');
  };
  const translateMissing = async () => {
    if (!apiKey) { setTr({ busy: false, error: 'no_key' }); return; }
    setTr({ busy: true, error: '' });
    try {
      const english = await translateLyrics(provider, apiKey, language, untranslated.map(i => lines[i].korean), { title: song.title, artist: song.artist });
      const byIdx = Object.fromEntries(untranslated.map((i, k) => [i, english[k]]));
      onSave({ ...song, lines: lines.map((l, i) => (byIdx[i] ? { ...l, english: byIdx[i] } : l)) });
      if (!showTr) toggleTr();
      setTr({ busy: false, error: '' });
      flash(`Translated ${untranslated.length} ${untranslated.length === 1 ? 'line' : 'lines'}`, 'success');
    } catch (e) {
      setTr({ busy: false, error: e.message || 'The translation did not work. Try again.' });
    }
  };

  const listed = useMemo(() => new Map(topLevel.map(w => [w.hangul.trim(), w])), [topLevel]); // your Words list by Korean
  const findWords = async () => {
    if (!apiKey) { setExtract(x => ({ ...x, error: 'Add an AI key in Settings → AI Settings to use this.' })); return; }
    const text = lines.filter(l => !l.isSection && l.korean).map(l => l.korean).join('\n');
    if (!text) return;
    setExtract({ loading: true, error: '', open: false, candidates: [] });
    try {
      // Words already linked to this song are left out (the AI is told too, so it brings new ones);
      // words already in your list are marked (c.existing).
      const have = new Set(words.map(w => w.hangul?.trim()).filter(Boolean));
      const vocab = await extractVocabFromLyrics(provider, apiKey, language, text, [...have]);
      const list = (Array.isArray(vocab) ? vocab : []).filter(v => v?.hangul && !have.has(v.hangul.trim()));
      setExtract({ loading: false, error: '', open: true, candidates: list.map(v => ({ ...v, existing: listed.get(v.hangul.trim()) || null })) });
    } catch (e) {
      setExtract({ loading: false, error: e.message || 'Could not find words', open: false, candidates: [] });
    }
  };
  // New words become cards; a word already in your list is not duplicated, only linked to this song.
  const addFound = (picked) => {
    const fresh = picked.filter(c => !c.existing).map(c => withSongTag(createEntry({ type: 'word', hangul: c.hangul.trim(), meaning: c.meaning, part_of_speech: c.part_of_speech || '', formality: c.formality || '' })));
    const linked = picked.filter(c => c.existing).map(c => c.existing);
    fresh.forEach(w => onSaveWord(w, []));
    // Words you already have only get the tag; update() leaves their phrases and schedule alone.
    linked.forEach(w => { const t = withSongTag(w); if (t !== w) db.entries.update(w.id, { tags: t.tags }); });
    onSave({ ...song, progressLine: current, words: [...words, ...fresh.map(keepWord), ...linked.map(keepWord)] });
    setExtract(x => ({ ...x, open: false, candidates: [] }));
    const parts = [fresh.length && `added ${fresh.length} new`, linked.length && `linked ${linked.length} you already have`].filter(Boolean);
    if (parts.length) flash(parts.join(' · ').replace(/^./, ch => ch.toUpperCase()), 'success');
  };

  return (
    <div className="ks-sg-view">
      <button className="ks-btn-ghost ks-sg-back" onClick={onBack}><Icon size={15}>{PREV}</Icon>All songs</button>

      <header className="ks-sg-head">
        <div className="ks-sg-titles">
          <h1 className="ks-kr">{song.title || 'Untitled'}</h1>
          {song.artist && <span className="ks-sg-artist">{song.artist}</span>}
          {song.level && <span className="ks-td-tag new">{song.level}</span>}
          {(song.tags || []).map(t => <span key={t} className="ks-td-tag">{t}</span>)}
        </div>
        <span className="ks-sg-headbtns">
          {confirmDelete ? <>
            <span>Delete this song?</span>
            <button className="ks-btn-danger" onClick={onDelete}>Delete</button>
            <button className="ks-btn-ghost" onClick={() => setConfirmDelete(false)} autoFocus>Keep</button>
          </> : <>
            <button className="ks-btn-ghost" onClick={onEdit}>Edit lyrics</button>
            {onDelete && <button className="ks-btn-ghost ks-sg-del" onClick={() => setConfirmDelete(true)}>Delete song</button>}
          </>}
        </span>
      </header>

      <section className="ks-card ks-sg-player" aria-label="Player">
        <div className={`ks-sg-video${playerOpen && ytId ? ' open' : ''}`}>
          {playerOpen && ytId ? <SyncedYouTube key={playerKey} ref={playerRef} videoId={ytId} onTime={onTime} onPlaying={onPlaying} onError={setVideoError} rate={rate} /> : (
            <span className="ks-sg-thumb ks-wd-mesh m1 ks-dots">
              {ytId && <img src={`https://img.youtube.com/vi/${ytId}/mqdefault.jpg`} alt="" />}
            </span>
          )}
          {videoError !== null && (
            <div className="ks-sg-verr" role="alert">
              <b>{VIDEO_ERRORS[videoError]?.[0] || 'The video stopped'}</b>
              <span>{VIDEO_ERRORS[videoError]?.[1] || 'YouTube could not play it here.'}</span>
              <span className="ks-sg-verr-row">
                {(VIDEO_ERRORS[videoError]?.[2] ?? true)
                  ? <button onClick={() => { setVideoError(null); setPlayerKey(k => k + 1); }}>Try again</button>
                  : <a className="main" href={`https://www.youtube.com/results?search_query=${q}%20lyrics`} target="_blank" rel="noreferrer">Find another</a>}
                <a href={`https://www.youtube.com/watch?v=${ytId}`} target="_blank" rel="noreferrer">Open on YouTube</a>
              </span>
            </div>
          )}
        </div>
        <div className="ks-sg-controls">
          <button className="ks-sg-ctl" onClick={() => step(-1)} disabled={pos <= 1} aria-label="Previous line" title="Previous line (↑)"><Icon>{PREV}</Icon></button>
          <button className="ks-sg-ctl main" onClick={playPause} disabled={!ytId}
            aria-label={playing ? 'Pause' : 'Play'} title={ytId ? `${playing ? 'Pause' : 'Play'} (Space)` : 'Add a YouTube link in Edit lyrics'}>
            <Icon>{playing ? PAUSE : PLAY}</Icon>
          </button>
          <button className="ks-sg-ctl" onClick={() => step(1)} disabled={pos >= total} aria-label="Next line" title="Next line (↓)"><Icon>{NEXT}</Icon></button>
        </div>
        <div className="ks-sg-track">
          <span>{pos ? `Line ${pos}` : 'Start'}</span>
          <span className="ks-sg-bar" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={pos} aria-label="Progress through the song"><i style={{ width: `${total ? pos / total * 100 : 0}%` }} /></span>
          <span>of {total}</span>
        </div>
        {ytId && (
          <span className="ks-sg-speed" role="group" aria-label="Playback speed">
            <span className="ks-td-lbl">Speed</span>
            {RATES.map(r => (
              <button key={r} className={rate === r ? 'on' : ''} aria-pressed={rate === r}
                onClick={() => { setRate(r); writeRate(r); }}>{r}×</button>
            ))}
          </span>
        )}
        <div className="ks-sg-toggles">
          {syncing ? <>
            <button className="ks-btn ks-sg-now" onClick={stamp}>Now · line {pos} of {total}</button>
            <button className="ks-sg-toggle" onClick={() => finishSync(false)}>Save timing</button>
            <button className="ks-sg-toggle" onClick={cancelSync}>Cancel</button>
          </> : <>
            <button className={`ks-sg-toggle${showTr ? ' on' : ''}`} onClick={toggleTr} aria-pressed={showTr}>Translations · {showTr ? 'on' : 'off'}</button>
            <button className={`ks-sg-toggle follow${follow ? ' on' : ''}`} onClick={toggleFollow} aria-pressed={follow}>Follow the song · {follow ? 'on' : 'off'}</button>
            {total > 0 && (
              <span className="ks-sg-trwrap">
                <button className={`ks-sg-toggle${untranslated.length ? ' ks-sg-translate' : ''}`} onClick={() => setFindOpen(o => !o)} aria-expanded={findOpen}>
                  {untranslated.length ? 'Add translation' : 'Translation'}
                </button>
                {findOpen && (
                  <span className="ks-sg-trmenu" role="menu">
                    <span className="ks-td-lbl">Find a translation</span>
                    {SITES.map(([name, href]) => <a key={name} role="menuitem" href={href} target="_blank" rel="noopener noreferrer">{name} ↗</a>)}
                    <button role="menuitem" onClick={() => { setFindOpen(false); setPasteOpen(true); }}>Paste translation…</button>
                    {lyricIdx.some(i => lines[i].english?.trim()) && <button role="menuitem" onClick={() => { setFindOpen(false); setPasteOpen('review'); }}>Check translations…</button>}
                    <button role="menuitem" onClick={() => { setFindOpen(false); translateMissing(); }} disabled={tr.busy || !untranslated.length}>
                      {tr.busy ? 'Translating…' : untranslated.length ? `Translate ${untranslated.length} lines with AI` : 'All lines translated'}
                    </button>
                  </span>
                )}
              </span>
            )}
            {ytId && total > 0 && <button className="ks-sg-toggle" onClick={startSync} title="Play the song and tap Space when each line starts">{canFollow ? 'Re-sync lines' : 'Sync lines'}</button>}
            {canFollow && playerOpen && (
              <span className="ks-sg-offset" role="group" aria-label="Lyrics timing">
                <span className="ks-td-lbl ks-sg-offset-lbl">Lyrics timing</span>
                <button className={`match${matching ? ' on' : ''}`} onClick={() => setMatching(m => !m)} aria-pressed={matching}
                  title="Lyrics out of step with the video? Press, then click the line you hear right now">{matching ? 'Click the line you hear' : 'Match timing'}</button>
                <button onClick={() => nudge(-0.5)} title="Lyrics change too early: wait longer" aria-label="Lyrics later by half a second">−0.5s</button>
                <span aria-label="Current timing shift">{shownOffset > 0 ? '+' : ''}{shownOffset.toFixed(1)}s</span>
                <button onClick={() => nudge(0.5)} title="Lyrics change too late: change sooner" aria-label="Lyrics sooner by half a second">+0.5s</button>
                {hasTimingFix(song) && <button onClick={() => onSave(resetTiming(song))} title="Back to the lyrics' own timing">Reset</button>}
              </span>
            )}
          </>}
        </div>
      </section>
      {tr.error === 'no_key' && (
        <div className="ks-sg-synchint" role="status">Translations come from AI. Add a free key in <b>Settings → AI Settings</b> (Google Gemini: aistudio.google.com, a minute to set up), then press Translate again.</div>
      )}
      {tr.error && tr.error !== 'no_key' && <div className="ks-sg-error" role="alert">{tr.error}</div>}
      {matching && <div className="ks-sg-synchint" role="status">Click the line that is being sung <b>right now</b>. The lyrics follow the video from that line on; lines before it keep their timing. If they drift again later, match that spot the same way.</div>}
      {syncing && <div className="ks-sg-synchint" role="status">Press <b>Space</b> (or Now) the moment each highlighted line starts. Esc cancels.</div>}
      {!syncing && follow && ytId && !canFollow && total > 0 && (
        <div className="ks-sg-synchint" role="status">To make the lyrics follow the video, the lines need start times: press <b>Sync lines</b> and tap along once, or paste lyrics with times (LRC, e.g. [00:12.30]) in Edit lyrics.</div>
      )}

      <div className="ks-sg-body">
        <section className="ks-card ks-sg-lyrics-card">
          {total === 0 ? (
            <div className="ks-sg-nolyrics">
              <p>No lyrics yet.</p>
              <button className="ks-btn" onClick={onEdit}>Add lyrics</button>
            </div>
          ) : (
            <div className="ks-sg-lyrics" ref={lyricsRef}>
              {lines.map((line, i) => {
                if (line.isSection) return <div key={line.id} className="ks-sg-section">{line.korean.replace(/^\[(.+)\]$/, '$1')}</div>;
                const on = i === current;
                return (
                  <div key={line.id} ref={el => { lineRefs.current[i] = el; }}
                    className={`ks-sg-line${on ? ' on' : ''}${current >= 0 && i < current ? ' sung' : ''}`}
                    onClick={() => {
                      if (window.getSelection()?.toString() || syncing) return;
                      if (matching) { matchHere(i); return; }
                      goTo(i); // a timed line also moves the video there
                    }}>
                    <div className="ks-sg-line-text">
                      <div className="ks-kr ks-sg-ko">{line.korean}{syncing && Number.isFinite(timed[i]) && <span className="ks-sg-time">{fmt(timed[i])}</span>}</div>
                      {showTr && line.english?.trim() && needsTranslation(line) && <div className="ks-sg-en">{line.english}</div>}
                    </div>
                    {on && !syncing && (
                      <span className="ks-sg-line-speak" onClick={e => e.stopPropagation()}>
                        <button className="ks-sg-explain-btn" onClick={() => explainLine(i)} title="Ask AI to explain this line: words, grammar, pronunciation">
                          <Icon size={14}>{SPARK}</Icon>Explain
                        </button>
                        <SpeakButton text={line.korean} />
                      </span>
                    )}
                  </div>
                );
              })}
              <div className="ks-sg-end" aria-hidden="true" />
            </div>
          )}
        </section>

        <aside className="ks-card ks-sg-words" aria-label="Words from this song">
          <div className="ks-td-hd"><h3>Words from this song</h3><span className="ks-td-lbl">{words.length} saved</span></div>
          <p className="ks-sg-hint">Select a word in the lyrics, then Add.</p>
          <button className={`ks-btn${selection ? '' : '-ghost'} ks-sg-addbtn`} onClick={() => setWordModal({ prefill: selection })}>
            {selection ? <>Add <span className="ks-kr">“{selection}”</span> to Words</> : 'Add a word'}
          </button>
          <div className="ks-sg-wordlist">
            {words.map(w => (
              <div key={w.id} className="ks-sg-word">
                <div>
                  <div><span className="ks-kr ks-sg-word-k">{w.hangul}</span>{w.part_of_speech && <span className="ks-sg-word-pos">{w.part_of_speech}</span>}</div>
                  <div className="ks-sg-word-m">{w.meaning}</div>
                </div>
                <button className="ks-btn-icon" onClick={() => editWord(w)} aria-label={`Edit ${w.hangul}`} title="Edit word"><Icon size={14}>{PEN}</Icon></button>
              </div>
            ))}
          </div>
          {extract.error && <div className="ks-sg-error" role="alert">{extract.error}</div>}
          <button className="ks-btn-ghost ks-sg-ai" onClick={findWords} disabled={extract.loading || !total}>
            <Icon size={16}>{SPARK}</Icon>{extract.loading ? 'Finding words…' : 'Find words with AI'}
          </button>
        </aside>
      </div>

      {explain && (
        <LineExplainModal line={lines[explain.i]?.korean || ''} state={explain} onRetry={() => explainLine(explain.i, true)}
          onAddWord={(w) => setWordModal({ prefill: w })} onClose={() => setExplain(null)} />
      )}
      {wordModal && (wordModal.word
        ? <EditWordModal editing={{ word: wordModal.word, children: wordModal.children || [] }} topLevel={topLevel} onSave={saveWord} onClose={() => setWordModal(null)} />
        : <AddWordModal prefillHangul={wordModal.prefill} topLevel={topLevel} onSave={saveWord} onClose={() => setWordModal(null)} />)}
      {pasteOpen && <PasteTranslationDialog lines={lines} review={pasteOpen === 'review'} title={song.title} artist={song.artist} onApply={applyTranslation} onClose={() => setPasteOpen(false)} />}
      {extract.open && (
        <ExtractVocabModal candidates={extract.candidates} onAdd={addFound} onClose={() => setExtract(x => ({ ...x, open: false }))} />
      )}
    </div>
  );
}
