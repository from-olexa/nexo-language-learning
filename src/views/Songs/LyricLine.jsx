import React, { useState } from 'react';
import SpeakButton from '../../components/SpeakButton';

function autoResize(el) {
  if (!el) return;
  el.style.height = 'auto';
  el.style.height = el.scrollHeight + 'px';
}

const XIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
  </svg>
);
// Two lines = translation under the line
const NoteIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
    <line x1="4" y1="8" x2="20" y2="8"/><line x1="4" y1="14" x2="15" y2="14"/>
  </svg>
);

// One editable lyric row. lyricIndex counts lyric lines only (null for section labels).
export default function LyricLine({ line, lyricIndex, isProgress, onUpdate, onDelete }) {
  const hasNote = !!line.english?.trim();
  const [noteOpen, setNoteOpen] = useState(hasNote);

  if (line.isSection) {
    const label = line.korean.replace(/^\[(.+)\]$/, '$1');
    return (
      <div className="ks-sg-erow section">
        <input className="ks-sg-section-input" value={label} onChange={e => onUpdate({ korean: `[${e.target.value}]` })} aria-label="Section label" />
        <button className="ks-sg-mini" onClick={() => onUpdate({ isSection: false })} title="Turn back into a lyric line" aria-label="Turn back into a lyric line">≡</button>
        <button className="ks-sg-mini danger" onClick={onDelete} aria-label="Delete section label"><XIcon /></button>
      </div>
    );
  }

  return (
    <div className={`ks-sg-erow${isProgress ? ' current' : ''}`}>
      <div className="ks-sg-erow-main">
        <span className="ks-sg-num">{lyricIndex}</span>
        <textarea className="ks-sg-ko-input ks-kr" lang="ko" rows={1} value={line.korean} aria-label={`Line ${lyricIndex}`}
          ref={el => { if (el && el.scrollHeight > el.clientHeight) autoResize(el); }}
          onChange={e => { autoResize(e.target); onUpdate({ korean: e.target.value }); }} />
        <SpeakButton text={line.korean} size="sm" />
        <button className={`ks-sg-mini${noteOpen || hasNote ? ' on' : ''}`} onClick={() => setNoteOpen(o => !o)}
          title={noteOpen ? 'Hide translation' : 'Add a translation'} aria-label={noteOpen ? 'Hide translation' : 'Add a translation'} aria-pressed={noteOpen}><NoteIcon /></button>
        <button className="ks-sg-mini" onClick={() => onUpdate({ isSection: true })} title="Make this a section label (Chorus, Verse…)" aria-label="Make this a section label">÷</button>
        <button className="ks-sg-mini danger" onClick={onDelete} aria-label={`Delete line ${lyricIndex}`}><XIcon /></button>
      </div>
      {noteOpen && (
        <textarea className="ks-sg-en-input" lang="en" rows={1} value={line.english || ''} placeholder="Translation or note"
          aria-label={`Translation of line ${lyricIndex}`}
          ref={el => { if (el) autoResize(el); }}
          onChange={e => { autoResize(e.target); onUpdate({ english: e.target.value }); }}
          autoFocus={!hasNote} />
      )}
    </div>
  );
}
