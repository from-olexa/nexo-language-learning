import React, { useState } from 'react';
import PageHeader from '../../components/PageHeader';
import { useSongs } from '../../hooks/useSongs';
import SongList from './SongList';
import SongEditor from './SongEditor';

export default function Songs({ onSaveWord, flash }) {
  const { songs, saveSong, deleteSong } = useSongs();
  const [editing, setEditing] = useState(null); // null = list view, song object = editor

  if (editing) {
    return (
      <>
        <PageHeader title="Songs" />
        <SongEditor
          song={editing.id ? editing : null}
          onSave={async (saved) => { await saveSong(saved); setEditing(saved); }}
          onBack={() => setEditing(null)}
          onSaveWord={onSaveWord}
          flash={flash}
        />
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Songs"
        subtitle={`${songs.length} ${songs.length === 1 ? 'song' : 'songs'}`}
      />
      <SongList
        songs={songs}
        onOpen={setEditing}
        onNew={setEditing}
        onDelete={deleteSong}
      />
    </>
  );
}
