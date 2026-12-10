import React, { useEffect, useMemo, useRef, useState } from 'react';

// Tag chips that stay short when there are many tags: the most used ones (and any selected) show inline,
// the rest are one click away in a popover with search. tags: [[tag, count]], sorted most used first.
export default function TagPicker({ tags, selected, onToggle, onClear, visible = 8, chipClass = 'ks-pr-chip' }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const box = useRef(null);
  const btn = useRef(null);

  const inline = useMemo(() => {
    const top = tags.slice(0, visible).map(([t]) => t);
    return tags.filter(([t]) => top.includes(t) || selected.has(t));
  }, [tags, selected, visible]);
  const hidden = tags.length - inline.length;
  const found = useMemo(() => {
    const s = q.trim().toLowerCase();
    return s ? tags.filter(([t]) => t.toLowerCase().includes(s)) : tags;
  }, [tags, q]);

  // Closes on Escape or a click outside; focus goes back to the button.
  useEffect(() => {
    if (!open) return;
    const close = () => { setOpen(false); setQ(''); btn.current?.focus(); };
    const onDown = (e) => { if (!box.current?.contains(e.target) && !btn.current?.contains(e.target)) { setOpen(false); setQ(''); } };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);

  const chip = (t, n) => (
    <button key={t} type="button" className={`${chipClass}${selected.has(t) ? ' on' : ''}`} aria-pressed={selected.has(t)} onClick={() => onToggle(t)}>
      {t}{n != null && <span>{n}</span>}
    </button>
  );

  return (
    <div className="ks-tagp">
      {inline.map(([t, n]) => chip(t, n))}
      {hidden > 0 && (
        <button ref={btn} type="button" className={`${chipClass} ks-tagp-more`} aria-expanded={open} aria-haspopup="dialog" onClick={() => setOpen(o => !o)}>
          More tags <span>{hidden}</span>
        </button>
      )}
      {open && (
        <div ref={box} className="ks-tagp-pop" role="dialog" aria-label="All tags">
          <div className="ks-tagp-head">
            <input className="ks-input ks-tagp-search" autoFocus value={q} onChange={e => setQ(e.target.value)} placeholder={`Search ${tags.length} tags`} aria-label="Search tags" />
            {selected.size > 0 && onClear && <button type="button" className="ks-btn-ghost" onClick={onClear}>Clear {selected.size}</button>}
          </div>
          <div className="ks-tagp-list">
            {found.length ? found.map(([t, n]) => chip(t, n)) : <span className="ks-td-lbl">No tag matches “{q}”.</span>}
          </div>
        </div>
      )}
    </div>
  );
}
