import React, { useState, useMemo } from 'react';
import { createSong } from '../../hooks/useSongs';

const delIcon = <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-2 14a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2L5 6"/></svg>;

export default function SongList({ songs, onOpen, onNew, onDelete }) {
  const [q, setQ] = useState('');

  const filtered = useMemo(() => {
    const qq = q.trim().toLowerCase();
    if (!qq) return songs;
    return songs.filter(s =>
      (s.title || '').toLowerCase().includes(qq) ||
      (s.artist || '').toLowerCase().includes(qq) ||
      (s.tags || []).some(t => t.toLowerCase().includes(qq))
    );
  }, [songs, q]);

  return (
    <div>
      <div style={{ display: 'flex', gap: 10, marginBottom: 12 }}>
        <button className="ks-btn" onClick={() => onNew(createSong())}>+ Add song</button>
        {songs.length > 0 && (
          <input className="ks-input ks-search" style={{ flex: 1 }}
            placeholder="Search title, artist, tags…"
            value={q} onChange={e => setQ(e.target.value)} />
        )}
      </div>

      {songs.length === 0 && (
        <div className="ks-card ks-empty" style={{ padding: '60px 20px' }}>
          <img src="/illus-movie.png" alt="" aria-hidden="true" style={{ width: 200, height: 200, objectFit: 'contain', marginBottom: 12 }} />
          <p style={{ marginBottom: 8 }}>No songs yet.</p>
          <p style={{ fontSize: 13, color: 'var(--text-3)', margin: 0 }}>
            Add a song, paste the Korean lyrics, and annotate line by line.
          </p>
        </div>
      )}

      {songs.length > 0 && filtered.length === 0 && (
        <div className="ks-card ks-empty" style={{ padding: '40px 20px' }}>No songs match.</div>
      )}

      {filtered.map(song => (
        <div key={song.id} className="ks-card" style={{ marginBottom: 8, padding: '14px 18px', display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ flex: 1, cursor: 'pointer' }} onClick={() => onOpen(song)}>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginBottom: 3 }}>
              <span style={{ fontSize: 16, fontWeight: 700 }}>{song.title || 'Untitled'}</span>
              {song.artist && <span style={{ fontSize: 13, color: 'var(--text-2)' }}>— {song.artist}</span>}
              {song.level && <span className={`ks-level-pill ${song.level}`}>{song.level}</span>}
              {song.youtube_url && <span style={{ fontSize: 11, color: 'var(--red)', fontWeight: 700 }}>▶ YT</span>}
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-3)' }}>
              {song.lines?.length || 0} lines
              {song.progressLine >= 0 ? ` · progress: line ${song.progressLine + 1}` : ''}
              {song.tags?.length > 0 ? ` · ${song.tags.join(', ')}` : ''}
            </div>
          </div>
          <button className="ks-btn-icon danger" onClick={() => onDelete(song.id)} title="Delete">{delIcon}</button>
        </div>
      ))}
    </div>
  );
}
