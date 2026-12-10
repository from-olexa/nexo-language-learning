import React, { useState, useCallback } from 'react';
import PageHeader from '../../components/PageHeader';
import LyricLine from './LyricLine';
import { extractYouTubeId } from './YouTubePlayer';
import { parseTags } from '../../lib/parsers';
import { uuid, nowISO } from '../../lib/utils';

// Lyrics editor: song details, pasting lyrics, and editing every line and its translation.
const isSectionLabel = (t) =>
  /^\[.+\]$/.test(t.trim()) ||
  /^(verse|chorus|bridge|intro|outro|hook|refrain|pre-?chorus|post-?chorus)\s*[\d:]*$/i.test(t.trim());

export default function SongEditor({ song, isNew, onSave, onBack, flash }) {
  const [isDirty, setIsDirty] = useState(false);
  const [title, setTitle] = useState(song?.title || '');
  const [artist, setArtist] = useState(song?.artist || '');
  const [level, setLevel] = useState(song?.level || '');
  const [tagsStr, setTagsStr] = useState((song?.tags || []).join(', '));
  const [lines, setLines] = useState(song?.lines || []);
  const [pasteText, setPasteText] = useState('');
  const [pasteMode, setPasteMode] = useState(!song?.lines?.length);
  const [youtubeUrl, setYoutubeUrl] = useState(song?.youtube_url || '');
  const [confirmLeave, setConfirmLeave] = useState(false);

  const dirty = (fn) => (e) => { setIsDirty(true); fn(e.target.value); };

  const parseLines = () => {
    setIsDirty(true);
    // LRC lines ("[01:12.30] 가사") keep their start time, so Follow the song works right away.
    setLines(pasteText.split('\n').map(l => l.trim()).filter(Boolean).map(l => {
      const m = l.match(/^\[(\d{1,2}):(\d{2}(?:\.\d{1,3})?)\]\s*(.*)$/);
      if (m && m[3]) return { id: uuid(), korean: m[3], english: '', isSection: isSectionLabel(m[3]), time: Number(m[1]) * 60 + Number(m[2]) };
      return { id: uuid(), korean: l, english: '', isSection: isSectionLabel(l) };
    }).filter(l => !/^\[(ti|ar|al|by|offset|length|re|ve):/i.test(l.korean)));
    setPasteMode(false); setPasteText('');
  };

  const updLine = useCallback((i, patch) => { setIsDirty(true); setLines(arr => arr.map((l, j) => j === i ? { ...l, ...patch } : l)); }, []);
  const addLine = () => { setIsDirty(true); setLines(arr => [...arr, { id: uuid(), korean: '', english: '', isSection: false }]); };
  const delLine = (i) => { setIsDirty(true); setLines(arr => arr.filter((_, j) => j !== i)); };

  const save = async () => {
    // Keep the current line on the same lyric if it still exists; otherwise start over.
    const currentId = song?.lines?.[song.progressLine]?.id;
    const progressLine = currentId ? lines.findIndex(l => l.id === currentId) : -1;
    await onSave({
      ...song, id: song?.id || uuid(), date_added: song?.date_added || nowISO(),
      title: title.trim(), artist: artist.trim(), level, tags: parseTags(tagsStr), lines, progressLine,
      youtube_url: youtubeUrl.trim(),
    });
    setIsDirty(false);
    flash('Song saved', 'success');
  };

  const leave = () => (isDirty ? setConfirmLeave(true) : onBack());
  const badUrl = youtubeUrl.trim() && !extractYouTubeId(youtubeUrl);
  let lyricIdx = 0;

  return (
    <div className="ks-sg-editor">
      <PageHeader
        title={isNew ? 'New song' : 'Edit lyrics'}
        subtitle={title || 'New song'}
        right={<>
          <button className="ks-btn-ghost" onClick={leave}>{isNew ? 'Cancel' : 'Back to song'}</button>
          <button className="ks-btn" onClick={save} disabled={!title.trim() && !lines.length}>Save</button>
        </>}
      />

      {confirmLeave && (
        <div className="ks-card ks-sg-confirm" role="alert">
          <span>You have unsaved changes.</span>
          <button className="ks-btn" onClick={async () => { await save(); setConfirmLeave(false); }}>Save</button>
          <button className="ks-btn-ghost" onClick={onBack}>Leave without saving</button>
          <button className="ks-btn-ghost" onClick={() => setConfirmLeave(false)}>Keep editing</button>
        </div>
      )}

      <section className="ks-card ks-sg-details">
        <label className="wide"><span>Title</span><input className="ks-input ks-kr" value={title} onChange={dirty(setTitle)} placeholder="아리랑" /></label>
        <label><span>Artist</span><input className="ks-input" value={artist} onChange={dirty(setArtist)} placeholder="Artist" /></label>
        <label><span>Level</span>
          <select className="ks-select" value={level} onChange={dirty(setLevel)}>
            <option value="">Not set</option>
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>
        </label>
        <label className="wide"><span>YouTube or YouTube Music link</span>
          <input className="ks-input" value={youtubeUrl} onChange={dirty(setYoutubeUrl)} placeholder="https://www.youtube.com/watch?v=…" aria-invalid={!!badUrl} />
          {badUrl && <em className="ks-sg-error">This doesn't look like a YouTube link.</em>}
        </label>
        <label><span>Tags</span><input className="ks-input" value={tagsStr} onChange={dirty(setTagsStr)} placeholder="ballad, k-drama" /></label>
      </section>

      <section className="ks-card ks-sg-edit-lyrics">
        <div className="ks-td-hd">
          <h3>Lyrics · {lines.filter(l => !l.isSection).length} lines</h3>
          {!pasteMode && <button className="ks-btn-ghost" onClick={() => setPasteMode(true)}>Paste lyrics again</button>}
        </div>
        {pasteMode ? (
          <div className="ks-sg-paste">
            <p className="ks-sg-hint">One line per row. Section labels like [Chorus] or Verse 1 are found automatically.</p>
            <textarea className="ks-input ks-kr" lang="ko" value={pasteText} onChange={e => setPasteText(e.target.value)}
              placeholder={'[Chorus]\n아리랑 아리랑 아라리요\n아리랑 고개로 넘어간다'} aria-label="Paste lyrics" />
            <div className="ks-sg-modal-actions start">
              <button className="ks-btn" onClick={parseLines} disabled={!pasteText.trim()}>Split into lines</button>
              {lines.length > 0 && <button className="ks-btn-ghost" onClick={() => setPasteMode(false)}>Cancel</button>}
            </div>
          </div>
        ) : (
          <>
            <p className="ks-sg-hint">Open the translation under a line with the lines icon. Turn a line into a section label with ÷.</p>
            <div className="ks-sg-edit-list">
              {lines.map((line, i) => {
                if (!line.isSection) lyricIdx++;
                return (
                  <LyricLine key={line.id} line={line} lyricIndex={line.isSection ? null : lyricIdx}
                    isProgress={i === song?.progressLine} onUpdate={patch => updLine(i, patch)} onDelete={() => delLine(i)} />
                );
              })}
            </div>
            <button className="ks-btn-ghost" onClick={addLine}>Add line</button>
          </>
        )}
      </section>
    </div>
  );
}
