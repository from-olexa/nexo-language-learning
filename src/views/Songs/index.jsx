import React, { useState } from 'react';
import '../../styles/ds-songs.css';
import PageHeader from '../../components/PageHeader';
import { useSongs, createSong } from '../../hooks/useSongs';
import SongList from './SongList';
import SongView from './SongView';
import SongEditor from './SongEditor';
import AddSongDialog from './AddSongDialog';

// Songs: a list of songs, a sing-along view of one song (lyrics first), and the lyrics editor.
export default function Songs({ onSaveWord, flash, entries = [] }) {
  const topLevel = entries.filter(e => e.type === 'word');
  const { songs, saveSong, deleteSong } = useSongs();
  // { id, mode: 'view' | 'edit' } — the song itself is read from the live list so edits show at once.
  const [open, setOpen] = useState(null);
  const [draft, setDraft] = useState(null); // a new song that is not saved yet
  const [adding, setAdding] = useState(false);

  const song = open && (songs.find(s => s.id === open.id) || (draft?.id === open.id ? draft : null));

  if (song && open.mode === 'edit') {
    return (
      <SongEditor
        song={song}
        isNew={!songs.some(s => s.id === song.id)}
        onSave={async (saved) => { await saveSong(saved); setDraft(null); setOpen({ id: saved.id, mode: 'view' }); }}
        onBack={() => { const saved = songs.some(s => s.id === song.id); setDraft(null); setOpen(saved ? { id: song.id, mode: 'view' } : null); }}
        flash={flash}
      />
    );
  }

  if (song) {
    return (
      <SongView
        topLevel={topLevel}
        song={song}
        onSave={saveSong}
        onEdit={() => setOpen({ id: song.id, mode: 'edit' })}
        onBack={() => setOpen(null)}
        onDelete={async () => { const title = song.title; setOpen(null); await deleteSong(song.id); flash(`Deleted "${title || 'Untitled'}"`, 'success'); }}
        onSaveWord={onSaveWord}
        flash={flash}
      />
    );
  }

  const lines = songs.reduce((n, s) => n + (s.lines || []).filter(l => !l.isSection).length, 0);
  return (
    <>
      <PageHeader
        title="Songs"
        subtitle={songs.length ? `${songs.length} ${songs.length === 1 ? 'song' : 'songs'}, ${lines} lines to sing along` : 'Learn with the songs you love'}
        right={<button className="ks-btn" onClick={() => setAdding(true)}>Add song</button>}
      />
      <SongList songs={songs} onOpen={(s) => setOpen({ id: s.id, mode: 'view' })} onDelete={deleteSong} />
      {adding && (
        <AddSongDialog
          onClose={() => setAdding(false)}
          onCreated={async (s, { translated }) => {
            await saveSong(s);
            setAdding(false);
            setOpen({ id: s.id, mode: 'view' });
            flash(`Added "${s.title}"${translated ? ' with translations' : ''}`, 'success');
          }}
          onManual={(prefill) => { const s = createSong(prefill); setAdding(false); setDraft(s); setOpen({ id: s.id, mode: 'edit' }); }}
        />
      )}
    </>
  );
}
