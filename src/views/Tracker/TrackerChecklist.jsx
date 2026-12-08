import React, { useMemo, useState, useRef, useEffect } from 'react';

function ProgressBar({ value, total }) {
  const pct = total > 0 ? Math.round((value / total) * 100) : 0;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <div style={{ flex: 1, height: 5, background: 'var(--border)', borderRadius: 4, overflow: 'hidden' }}>
        <div style={{ width: `${pct}%`, height: '100%', background: 'var(--accent)', borderRadius: 4, transition: 'width 0.3s' }} />
      </div>
      <span style={{ fontSize: 11, color: 'var(--text-3)', whiteSpace: 'nowrap' }}>{value}/{total}</span>
    </div>
  );
}

function EditableItem({ item, onToggle, onUpdate, onDelete }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const inputRef = useRef(null);

  useEffect(() => { if (editing) inputRef.current?.focus(); }, [editing]);

  const startEdit = (e) => { e.preventDefault(); setDraft(item.text); setEditing(true); };
  const save = () => { if (draft.trim()) onUpdate(item.id, draft.trim()); setEditing(false); };
  const cancel = () => setEditing(false);

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '4px 8px', borderRadius: 6, minHeight: 32 }}
      onMouseEnter={e => e.currentTarget.style.background = 'var(--surface-2)'}
      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
      <input type="checkbox" checked={item.checked} onChange={e => onToggle(item.id, e.target.checked)}
        style={{ flexShrink: 0, accentColor: 'var(--accent)', cursor: 'pointer', width: 15, height: 15 }} />

      {editing ? (
        <>
          <input ref={inputRef} value={draft} onChange={e => setDraft(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') save(); if (e.key === 'Escape') cancel(); }}
            onBlur={save}
            style={{ flex: 1, fontSize: 14, padding: '2px 6px', border: '1px solid var(--accent)', borderRadius: 4, background: 'var(--surface)', color: 'var(--text-1)', outline: 'none' }} />
        </>
      ) : (
        <>
          <span onClick={startEdit} title="Click to edit"
            style={{ flex: 1, fontSize: 14, lineHeight: 1.5, cursor: 'text',
              color: item.checked ? 'var(--text-3)' : 'var(--text-1)',
              textDecoration: item.checked ? 'line-through' : 'none' }}>
            {item.text}
          </span>
          <button onClick={() => onDelete(item.id)} title="Delete item"
            style={{ flexShrink: 0, fontSize: 14, color: 'var(--text-3)', background: 'none', border: 'none', cursor: 'pointer', lineHeight: 1, padding: '0 2px', borderRadius: 3 }}
            onMouseEnter={e => e.currentTarget.style.color = 'var(--red)'}
            onMouseLeave={e => e.currentTarget.style.color = 'var(--text-3)'}>
            ×
          </button>
        </>
      )}
    </div>
  );
}

function AddItemRow({ level, category, onAdd }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const inputRef = useRef(null);

  useEffect(() => { if (open) inputRef.current?.focus(); }, [open]);

  const confirm = () => {
    if (text.trim()) { onAdd(level, category, text.trim()); setText(''); setOpen(false); }
  };

  if (!open) return (
    <button onClick={() => setOpen(true)}
      style={{ fontSize: 11, color: 'var(--text-3)', background: 'none', border: 'none', cursor: 'pointer', padding: '3px 8px 3px 33px', display: 'block', textAlign: 'left' }}
      onMouseEnter={e => e.currentTarget.style.color = 'var(--accent)'}
      onMouseLeave={e => e.currentTarget.style.color = 'var(--text-3)'}>
      + add item
    </button>
  );

  return (
    <div style={{ display: 'flex', gap: 8, padding: '4px 8px 4px 33px' }}>
      <input ref={inputRef} value={text} onChange={e => setText(e.target.value)}
        onKeyDown={e => { if (e.key === 'Enter') confirm(); if (e.key === 'Escape') { setOpen(false); setText(''); } }}
        placeholder="new item…"
        style={{ flex: 1, fontSize: 13, padding: '3px 8px', border: '1px solid var(--accent)', borderRadius: 4, background: 'var(--surface)', color: 'var(--text-1)', outline: 'none' }} />
      <button className="ks-btn-mini" onClick={confirm} disabled={!text.trim()}>Add</button>
      <button className="ks-btn-ghost" style={{ fontSize: 12 }} onClick={() => { setOpen(false); setText(''); }}>✕</button>
    </div>
  );
}

export default function TrackerChecklist({ items, onToggle, onUpdate, onDelete, onAdd }) {
  const grouped = useMemo(() => {
    const levelMap = new Map();
    for (const item of items) {
      if (!levelMap.has(item.level)) levelMap.set(item.level, new Map());
      const catMap = levelMap.get(item.level);
      if (!catMap.has(item.category)) catMap.set(item.category, []);
      catMap.get(item.category).push(item);
    }
    return levelMap;
  }, [items]);

  const total = items.length;
  const done = items.filter(i => i.checked).length;

  if (items.length === 0) {
    return (
      <div className="ks-card ks-empty" style={{ padding: '60px 20px', textAlign: 'center' }}>
        <img src="/illus-tracker.png" alt="" aria-hidden="true" style={{ width: 180, height: 180, objectFit: 'contain', marginBottom: 12 }} />
        <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 6 }}>No roadmap yet</div>
        <div style={{ fontSize: 13, color: 'var(--text-3)', lineHeight: 1.6 }}>
          Use <strong>Get roadmap prompt</strong> above to generate one with any AI chatbot,<br />
          then paste the result in <strong>Import</strong>.
        </div>
      </div>
    );
  }

  return (
    <div>
      <div style={{ background: '#1a1a22', borderRadius: 14, padding: '12px 18px', marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <span style={{ fontSize: 13, fontWeight: 600, color: 'rgba(255,255,255,0.85)' }}>Overall progress</span>
          <span style={{ fontSize: 13, color: done === total ? 'var(--green)' : 'rgba(255,255,255,0.4)' }}>
            {done === total ? 'Complete!' : `${Math.round((done / total) * 100)}%`}
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{ flex: 1, height: 5, background: 'rgba(255,255,255,0.08)', borderRadius: 4, overflow: 'hidden' }}>
            <div style={{ width: `${total > 0 ? Math.round((done / total) * 100) : 0}%`, height: '100%', background: 'var(--accent)', borderRadius: 4, transition: 'width 0.3s' }} />
          </div>
          <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.35)', whiteSpace: 'nowrap' }}>{done}/{total}</span>
        </div>
      </div>

      {Array.from(grouped.entries()).map(([level, catMap]) => {
        const levelItems = Array.from(catMap.values()).flat();
        const levelDone = levelItems.filter(i => i.checked).length;
        return (
          <div key={level} style={{ marginBottom: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 12, paddingBottom: 10, borderBottom: '2px solid var(--accent)' }}>
              <span style={{ fontSize: 16, fontWeight: 800, flex: 1 }}>{level}</span>
              <div style={{ minWidth: 140 }}>
                <ProgressBar value={levelDone} total={levelItems.length} />
              </div>
            </div>

            {Array.from(catMap.entries()).map(([cat, catItems]) => {
              const catDone = catItems.filter(i => i.checked).length;
              return (
                <div key={cat} style={{ marginBottom: 14, marginLeft: 2 }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 4, padding: '0 8px' }}>
                    {cat} <span style={{ fontWeight: 400 }}>{catDone}/{catItems.length}</span>
                  </div>
                  {catItems.map(item => (
                    <EditableItem key={item.id} item={item} onToggle={onToggle} onUpdate={onUpdate} onDelete={onDelete} />
                  ))}
                  <AddItemRow level={level} category={cat} onAdd={onAdd} />
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}
