import React, { useMemo, useState, useRef, useEffect } from 'react';
import Illustration from '../../components/Illustration';

// The roadmap as a path: each level is a stretch of milestones on one line. Done ones carry a check,
// the first open one is "next" (outlined), the rest wait. Milestones are wide cards, so long items fit on one line.
// Left: a summary of where you are (next milestone, overall and per-level progress).

const CHECK = <polyline points="5 12.5 10 17 19 7" />;
const X = <path d="M18 6 6 18M6 6l12 12" />;
const PLUS = <path d="M12 5v14M5 12h14" />;
const Icon = ({ d, size = 14, w = 2.2 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>
);

function Milestone({ item, isNext, onToggle, onUpdate, onDelete }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const inputRef = useRef(null);
  useEffect(() => { if (editing) inputRef.current?.focus(); }, [editing]);

  const save = () => { if (draft.trim() && draft.trim() !== item.text) onUpdate(item.id, draft.trim()); setEditing(false); };
  const state = item.checked ? 'done' : isNext ? 'next' : 'todo';

  return (
    <li className={`ks-tr-ms ${state}`}>
      <button className="ks-tr-dot" role="checkbox" aria-checked={item.checked} onClick={() => onToggle(item.id, !item.checked)}
        aria-label={`${item.checked ? 'Mark as not done' : 'Mark as done'}: ${item.text}`}>
        {item.checked && <Icon d={CHECK} size={14} w={2.8} />}
      </button>
      <div className="ks-tr-card">
        {editing ? (
          <input ref={inputRef} className="ks-tr-edit" value={draft} onChange={e => setDraft(e.target.value)} onBlur={save}
            onKeyDown={e => { if (e.key === 'Enter') save(); if (e.key === 'Escape') setEditing(false); }} aria-label="Milestone text" />
        ) : (
          <button className="ks-tr-text" onClick={() => { setDraft(item.text); setEditing(true); }} title="Click to edit">{item.text}</button>
        )}
        <span className="ks-tr-cat">{isNext ? 'Next' : item.category}</span>
        <button className="ks-tr-del" onClick={() => onDelete(item.id)} aria-label={`Delete ${item.text}`} title="Delete"><Icon d={X} /></button>
      </div>
    </li>
  );
}

function AddMilestone({ level, categories, onAdd }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [cat, setCat] = useState(categories[categories.length - 1] || 'General');
  const inputRef = useRef(null);
  useEffect(() => { if (open) inputRef.current?.focus(); }, [open]);
  const confirm = () => { if (text.trim()) { onAdd(level, cat, text.trim()); setText(''); setOpen(false); } };

  if (!open) return (
    <li className="ks-tr-ms add">
      <span className="ks-tr-dot" aria-hidden="true"><Icon d={PLUS} size={12} /></span>
      <button className="ks-tr-addbtn" onClick={() => setOpen(true)}>Add a milestone to {level}</button>
    </li>
  );
  return (
    <li className="ks-tr-ms add">
      <span className="ks-tr-dot" aria-hidden="true"><Icon d={PLUS} size={12} /></span>
      <div className="ks-tr-card ks-tr-addform">
        <input ref={inputRef} className="ks-tr-edit" value={text} onChange={e => setText(e.target.value)} placeholder="New milestone"
          onKeyDown={e => { if (e.key === 'Enter') confirm(); if (e.key === 'Escape') { setOpen(false); setText(''); } }} aria-label="New milestone" />
        <select className="ks-tr-select" value={cat} onChange={e => setCat(e.target.value)} aria-label="Category">
          {categories.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        <button className="ks-btn" onClick={confirm} disabled={!text.trim()}>Add</button>
        <button className="ks-btn-ghost" onClick={() => { setOpen(false); setText(''); }}>Cancel</button>
      </div>
    </li>
  );
}

export default function TrackerChecklist({ items, onToggle, onUpdate, onDelete, onAdd }) {
  // Levels in roadmap order; inside a level, milestones keep their category order.
  const levels = useMemo(() => {
    const map = new Map();
    for (const item of items) {
      if (!map.has(item.level)) map.set(item.level, new Map());
      const cats = map.get(item.level);
      if (!cats.has(item.category)) cats.set(item.category, []);
      cats.get(item.category).push(item);
    }
    return [...map].map(([level, cats]) => ({ level, categories: [...cats.keys()], items: [...cats.values()].flat() }));
  }, [items]);

  const total = items.length;
  const done = items.filter(i => i.checked).length;
  const next = levels.flatMap(l => l.items).find(i => !i.checked);
  const nextLevel = next && levels.find(l => l.items.includes(next));
  const pct = total ? Math.round(done / total * 100) : 0;

  if (items.length === 0) {
    return (
      <div className="ks-card ks-empty" style={{ padding: '60px 20px', textAlign: 'center' }}>
        <Illustration name="tracker" size={180} style={{ marginBottom: 12 }} />
        <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 6 }}>No roadmap yet</div>
        <div style={{ fontSize: 13, color: 'var(--text-3)', lineHeight: 1.6 }}>
          Use <strong>Get roadmap prompt</strong> above to generate one with any AI chatbot,<br />
          then paste the result in <strong>Import</strong>.
        </div>
      </div>
    );
  }

  return (
    <div className="ks-tr">
      <aside className="ks-tr-side">
        <section className="ks-card ks-tr-sum">
          <span className="ks-td-lbl">{next ? 'Next milestone' : 'Roadmap'}</span>
          <h2>{next ? next.text : 'All done'}</h2>
          <p>{next ? `${nextLevel.level} · ${next.category}` : `You finished all ${total} milestones.`}</p>
          <div className="ks-tr-big"><b>{pct}%</b><span>{done} of {total} done</span></div>
          <div className="ks-tr-bar" aria-hidden="true"><i style={{ width: `${pct}%` }} /></div>
        </section>
        <section className="ks-card ks-tr-levels">
          <h3>Levels</h3>
          {levels.map(l => {
            const d = l.items.filter(i => i.checked).length;
            return (
              <a key={l.level} href={`#tr-${encodeURIComponent(l.level)}`} className="ks-tr-lv"
                onClick={e => { e.preventDefault(); document.getElementById(`tr-${l.level}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }}>
                <span className="name">{l.level}</span><span className="n">{d}/{l.items.length}</span>
                <span className="ks-tr-bar sm" aria-hidden="true"><i style={{ width: `${l.items.length ? d / l.items.length * 100 : 0}%` }} /></span>
              </a>
            );
          })}
        </section>
      </aside>

      <div className="ks-tr-path ks-dots">
        {levels.map(l => {
          const d = l.items.filter(i => i.checked).length;
          return (
            <section key={l.level} id={`tr-${l.level}`} className="ks-tr-level">
              <div className="ks-tr-lvhead"><h3>{l.level}</h3><span>{d} of {l.items.length}</span></div>
              <ol className="ks-tr-list">
                {l.items.map(item => (
                  <Milestone key={item.id} item={item} isNext={item === next} onToggle={onToggle} onUpdate={onUpdate} onDelete={onDelete} />
                ))}
                <AddMilestone level={l.level} categories={l.categories} onAdd={onAdd} />
              </ol>
            </section>
          );
        })}
      </div>
    </div>
  );
}
