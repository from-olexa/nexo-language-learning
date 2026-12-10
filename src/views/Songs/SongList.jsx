import React, { useState, useMemo } from 'react';
import Illustration from '../../components/Illustration';
import { extractYouTubeId } from './YouTubePlayer';

const SearchIcon = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
);
const PlayIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
);

// Lyric lines only (section labels such as "Chorus" are not counted).
const lyricCount = (s) => (s.lines || []).filter(l => !l.isSection).length;
// The current line, counted among lyric lines; a saved section label means the lyric right after it.
const progressOf = (s) => {
  const lines = s.lines || [];
  let i = s.progressLine ?? -1;
  while (i >= 0 && i < lines.length && lines[i].isSection) i++;
  return i >= 0 && i < lines.length ? lines.slice(0, i + 1).filter(l => !l.isSection).length : 0;
};

export default function SongList({ songs, onOpen, onDelete }) {
  const [q, setQ] = useState('');
  const [confirmId, setConfirmId] = useState(null);

  const filtered = useMemo(() => {
    const qq = q.trim().toLowerCase();
    if (!qq) return songs;
    return songs.filter(s =>
      (s.title || '').toLowerCase().includes(qq) ||
      (s.artist || '').toLowerCase().includes(qq) ||
      (s.tags || []).some(t => t.toLowerCase().includes(qq))
    );
  }, [songs, q]);

  if (songs.length === 0) {
    return (
      <div className="ks-card ks-sg-empty">
        <Illustration name="movie" size={190} />
        <h3>No songs yet</h3>
        <p>Add a song, paste the Korean lyrics, and sing along line by line with the translation underneath.</p>
      </div>
    );
  }

  return (
    <div className="ks-sg-list">
      <label className="ks-wd-search ks-sg-search">
        <SearchIcon />
        <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search title, artist or tag" aria-label="Search songs" />
      </label>

      {filtered.length === 0 && <div className="ks-card ks-sg-none">No songs match “{q}”.</div>}

      <div className="ks-sg-grid">
        {filtered.map((song, i) => {
          const total = lyricCount(song), done = progressOf(song);
          const ytId = extractYouTubeId(song.youtube_url);
          return (
            <article key={song.id} className="ks-card ks-sg-card">
              <button className="ks-sg-open" onClick={() => onOpen(song)} aria-label={`Open ${song.title || 'Untitled song'}`}>
                <span className={`ks-sg-thumb ks-wd-mesh ${i % 2 ? 'm3' : 'm1'} ks-dots`}>
                  {ytId && <img src={`https://img.youtube.com/vi/${ytId}/mqdefault.jpg`} alt="" loading="lazy" />}
                  <span className="ks-sg-thumb-play"><PlayIcon /></span>
                </span>
                <span className="ks-sg-card-body">
                  <span className="ks-sg-card-title ks-kr">{song.title || 'Untitled'}</span>
                  <span className="ks-sg-card-artist">{song.artist || 'Unknown artist'}</span>
                  <span className="ks-sg-tags">
                    {song.level && <span className="ks-td-tag new">{song.level}</span>}
                    {(song.tags || []).map(t => <span key={t} className="ks-td-tag">{t}</span>)}
                  </span>
                  <span className="ks-sg-card-progress">
                    <span className="ks-sg-bar" aria-hidden="true"><i style={{ width: `${total ? Math.round(done / total * 100) : 0}%` }} /></span>
                    <span>{done ? `Line ${done} of ${total}` : `${total} ${total === 1 ? 'line' : 'lines'}`}</span>
                  </span>
                </span>
              </button>
              <div className="ks-sg-card-foot">
                {confirmId === song.id ? (
                  <>
                    <span>Delete this song?</span>
                    <button className="ks-btn-danger" onClick={() => { onDelete(song.id); setConfirmId(null); }}>Delete</button>
                    <button className="ks-btn-ghost" onClick={() => setConfirmId(null)}>Keep</button>
                  </>
                ) : (
                  <button className="ks-sg-link" onClick={() => setConfirmId(song.id)}>Delete</button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
