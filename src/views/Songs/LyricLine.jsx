import React, { useState } from 'react';
import SpeakButton from '../../components/SpeakButton';

function autoResize(el) {
  if (!el) return;
  el.style.height = 'auto';
  el.style.height = el.scrollHeight + 'px';
}

const XIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
  </svg>
);

// Two horizontal lines = subtitle/translation icon
const NoteIcon = ({ active }) => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={active ? 2.5 : 2} strokeLinecap="round">
    <line x1="4" y1="8" x2="20" y2="8"/>
    <line x1="4" y1="14" x2="15" y2="14"/>
  </svg>
);

// lyricIndex: 1-based count of lyric lines only (null for section rows, which are rendered differently)
export default function LyricLine({ line, lyricIndex, isProgress, onUpdate, onDelete }) {
  const [noteOpen, setNoteOpen] = useState(false);
  const [hovered, setHovered] = useState(false);
  const hasNote = !!line.english?.trim();

  if (line.isSection) {
    const label = line.korean.replace(/^\[(.+)\]$/, '$1');
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '14px 0 4px' }}>
        <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
        <input value={label} onChange={e => onUpdate({ korean: `[${e.target.value}]` })}
          style={{ width: 'auto', minWidth: 60, textAlign: 'center', fontSize: 11, fontWeight: 700,
            textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-3)',
            background: 'var(--surface-2)', padding: '3px 10px', border: '1px solid var(--border)',
            borderRadius: 4, outline: 'none' }} />
        <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
        <button className="ks-btn-icon" onClick={() => onUpdate({ isSection: false })} title="Convert back to lyric line" style={{ opacity: 0.4, fontSize: 11 }}>≡</button>
        <button className="ks-btn-icon danger" onClick={onDelete}><XIcon /></button>
      </div>
    );
  }

  return (
    <div
      style={{ marginBottom: 4, padding: '5px 8px', borderRadius: 8,
        border: `1.5px solid ${isProgress ? 'var(--accent)' : 'var(--border)'}`,
        background: isProgress ? 'var(--accent-soft)' : 'var(--surface)' }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div style={{ display: 'flex', gap: 5, alignItems: 'flex-start', minWidth: 0 }}>
        {/* Line number — lyric-only count, so it matches the progress counter */}
        <span style={{ fontSize: 10, color: 'var(--text-3)', minWidth: 18, paddingTop: 7, textAlign: 'right', flexShrink: 0 }}>
          {lyricIndex}
        </span>

        <textarea className="ks-kr-input" lang="ko" rows={1}
          style={{ flex: 1, minWidth: 0, resize: 'none', overflow: 'hidden', fontSize: 15,
            lineHeight: 1.5, padding: '4px 6px', background: 'transparent', border: 'none',
            outline: 'none', fontFamily: "'Noto Sans KR', sans-serif", display: 'block' }}
          value={line.korean}
          ref={el => { if (el && el.scrollHeight > el.clientHeight) autoResize(el); }}
          onChange={e => { autoResize(e.target); onUpdate({ korean: e.target.value }); }} />

        {/* ÷ divider converter — very subtle, right after the text */}
        <button
          className="ks-btn-icon"
          onClick={() => onUpdate({ isSection: true })}
          title="Convert to section divider (e.g. Chorus, Verse)"
          style={{ opacity: hovered ? 0.25 : 0.05, fontSize: 11, transition: 'opacity 0.15s', flexShrink: 0 }}>
          ÷
        </button>

        <SpeakButton text={line.korean} size="sm" />

        {/* Note toggle — clearly visible, at the action end of the row */}
        <button
          onClick={() => setNoteOpen(o => !o)}
          title={noteOpen ? 'Hide translation' : 'Add translation / note'}
          style={{ flexShrink: 0, border: 'none', background: 'transparent', cursor: 'pointer',
            padding: '5px 4px', lineHeight: 1,
            color: (noteOpen || hasNote) ? 'var(--accent)' : 'var(--text-3)',
            opacity: (noteOpen || hasNote) ? 1 : (hovered ? 0.65 : 0.35),
            transition: 'opacity 0.15s, color 0.15s' }}>
          <NoteIcon active={noteOpen || hasNote} />
        </button>

        <button className="ks-btn-icon danger" onClick={onDelete} style={{ flexShrink: 0 }}><XIcon /></button>
      </div>

      {noteOpen && (
        <div style={{ marginTop: 4, marginLeft: 23, paddingTop: 5, borderTop: '1px solid var(--border)' }}>
          <textarea lang="en" rows={1}
            style={{ width: '100%', fontSize: 14, lineHeight: 1.6, color: 'var(--text-2)',
              background: 'transparent', border: 'none', outline: 'none', resize: 'none',
              overflow: 'hidden', boxSizing: 'border-box', fontFamily: 'inherit', display: 'block' }}
            value={line.english || ''}
            ref={el => { if (el) autoResize(el); }}
            onChange={e => { autoResize(e.target); onUpdate({ english: e.target.value }); }}
            placeholder="Translation / notes…"
            autoFocus={!hasNote} />
        </div>
      )}
    </div>
  );
}
