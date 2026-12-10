import React, { useState } from 'react';

// Words the AI found in the lyrics. New ones are ticked; ones already in your Words list are marked and
// left unticked (ticking one links it to the song instead of adding it twice).
export default function ExtractVocabModal({ candidates, onAdd, onClose }) {
  const [picked, setPicked] = useState(() => new Set(candidates.map((c, i) => (c.existing ? -1 : i)).filter(i => i >= 0)));
  const known = candidates.filter(c => c.existing).length;
  const toggle = (i) => setPicked(prev => { const next = new Set(prev); next.has(i) ? next.delete(i) : next.add(i); return next; });

  return (
    <div className="ks-modal-bg" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="ks-modal ks-sg-extract" role="dialog" aria-modal="true" aria-label="Words found in this song">
        <h2>Words found in this song</h2>
        {candidates.length === 0 ? (
          <p className="ks-sg-hint">No new words found. Everything in these lyrics is already in your list.</p>
        ) : (
          <>
            <p className="ks-sg-hint">{candidates.length} found{known ? ` · ${known} already in your words` : ''} · {picked.size} selected</p>
            <div className="ks-sg-extract-list">
              {candidates.map((c, i) => (
                <label key={i} className="ks-sg-extract-row">
                  <input type="checkbox" checked={picked.has(i)} onChange={() => toggle(i)} />
                  <span className="ks-kr ks-sg-word-k">{c.hangul}</span>
                  <span className="ks-sg-word-m">{c.meaning}</span>
                  {c.part_of_speech && <span className="ks-sg-word-pos">{c.part_of_speech}</span>}
                  {c.existing && <span className="ks-sg-known">In your words</span>}
                </label>
              ))}
            </div>
          </>
        )}
        <div className="ks-sg-modal-actions">
          <button className="ks-btn-ghost" onClick={onClose}>Cancel</button>
          {candidates.length > 0 && (
            <button className="ks-btn" disabled={!picked.size} onClick={() => onAdd(candidates.filter((_, i) => picked.has(i)))}>
              Add {picked.size || ''} {picked.size === 1 ? 'word' : 'words'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
