import React, { useState, useMemo } from 'react';
import WordForm from './WordForm';
import SpeakButton from '../../components/SpeakButton';
import { FORMALITY_OPTIONS, FORMALITY_SHORT, POS_OPTIONS } from '../../constants';
import { srsDefaultsForStatus } from '../../lib/srs';

const STATUS_ORDER = ['new', 'learning', 'reviewing', 'mastered'];

export default function Browse({ topLevel, childrenByParent, onUpsertWithChildren, onDelete, flash, onAddStarter }) {
  const [q, setQ] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [posFilter, setPosFilter] = useState('all');
  const [formalityFilter, setFormalityFilter] = useState('all');
  const [tagFilter, setTagFilter] = useState('all');
  const [sortBy, setSortBy] = useState('recent');
  const [editing, setEditing] = useState(null);
  const [confirmDel, setConfirmDel] = useState(null);
  const [showFilters, setShowFilters] = useState(false);
  const [expanded, setExpanded] = useState({});

  const allTags = useMemo(() => {
    const set = new Set();
    topLevel.forEach(e => (e.tags || []).forEach(t => set.add(t)));
    return Array.from(set).sort();
  }, [topLevel]);

  const hangulCounts = useMemo(() => {
    const counts = new Map();
    topLevel.forEach(e => counts.set(e.hangul, (counts.get(e.hangul) || 0) + 1));
    return counts;
  }, [topLevel]);

  const filtered = useMemo(() => {
    const qq = q.trim().toLowerCase();
    let out = topLevel.filter(e => {
      if (statusFilter === 'weak') { if (!((e.miss_count || 0) >= 3 && e.status !== 'mastered')) return false; }
      else if (statusFilter === 'duplicate') { if ((hangulCounts.get(e.hangul) || 0) <= 1) return false; }
      else if (statusFilter !== 'all' && e.status !== statusFilter) return false;
      if (posFilter !== 'all' && e.part_of_speech !== posFilter) return false;
      if (formalityFilter !== 'all' && e.formality !== formalityFilter) return false;
      if (tagFilter !== 'all' && !(e.tags || []).includes(tagFilter)) return false;
      if (!qq) return true;
      const children = childrenByParent[e.id] || [];
      const matchSelf = e.hangul.toLowerCase().includes(qq) || e.meaning.toLowerCase().includes(qq) || (e.tags || []).some(t => t.toLowerCase().includes(qq)) || (e.notes || '').toLowerCase().includes(qq);
      const matchChild = children.some(c => c.hangul.toLowerCase().includes(qq) || c.meaning.toLowerCase().includes(qq));
      return matchSelf || matchChild;
    });
    if (sortBy === 'recent') out.sort((a, b) => new Date(b.date_added) - new Date(a.date_added));
    if (sortBy === 'oldest') out.sort((a, b) => new Date(a.date_added) - new Date(b.date_added));
    if (sortBy === 'hangul') out.sort((a, b) => a.hangul.localeCompare(b.hangul, 'ko'));
    if (sortBy === 'due') out.sort((a, b) => new Date(a.srs_next_due) - new Date(b.srs_next_due));
    if (statusFilter === 'duplicate') out.sort((a, b) => a.hangul.localeCompare(b.hangul, 'ko'));
    return out;
  }, [topLevel, childrenByParent, q, statusFilter, posFilter, formalityFilter, tagFilter, sortBy]);

  const activeFilterCount = [statusFilter, posFilter, formalityFilter, tagFilter].filter(v => v !== 'all').length;
  const clearFilters = () => { setStatusFilter('all'); setPosFilter('all'); setFormalityFilter('all'); setTagFilter('all'); };
  const toggleExpand = (id) => setExpanded(e => ({ ...e, [id]: !e[id] }));

  const cycleStatus = (entry) => {
    const next = STATUS_ORDER[(STATUS_ORDER.indexOf(entry.status) + 1) % STATUS_ORDER.length];
    const updated = { ...entry, ...srsDefaultsForStatus(next) };
    const children = childrenByParent[entry.id] || [];
    onUpsertWithChildren(updated, children);
    flash(`Status → ${next}`, 'success');
  };

  const editIcon = <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>;
  const delIcon = <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-2 14a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2L5 6"/></svg>;

  return (
    <div>
      <div style={{ display: 'flex', gap: 10, marginBottom: 12, flexWrap: 'wrap' }}>
        <input className="ks-input ks-search" style={{ flex: 1, minWidth: 240 }} placeholder="Search hangul, meaning, tags, notes…" value={q} onChange={e => setQ(e.target.value)} />
        <button className="ks-btn-ghost" onClick={() => setShowFilters(s => !s)} style={activeFilterCount > 0 ? { borderColor: 'var(--accent)', color: 'var(--accent)' } : {}}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>
          Filters {activeFilterCount > 0 && `· ${activeFilterCount}`}
        </button>
        <select className="ks-select" style={{ width: 'auto' }} value={sortBy} onChange={e => setSortBy(e.target.value)}>
          <option value="recent">Most recent</option>
          <option value="oldest">Oldest first</option>
          <option value="hangul">Hangul A–Z</option>
          <option value="due">Due soonest</option>
        </select>
      </div>

      {showFilters && (
        <div className="ks-card-flat" style={{ padding: 16, marginBottom: 12 }}>
          <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))' }}>
            <div>
              <label className="ks-label">Status</label>
              <select className="ks-select" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
                <option value="all">All</option>
                {['new', 'learning', 'reviewing', 'mastered'].map(s => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
                <option value="weak">⚠ Weak spots</option>
                <option value="duplicate">⊕ Same word, multiple meanings</option>
              </select>
            </div>
            <div>
              <label className="ks-label">Part of speech</label>
              <select className="ks-select" value={posFilter} onChange={e => setPosFilter(e.target.value)}>
                <option value="all">All</option>
                {POS_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div>
              <label className="ks-label">Formality</label>
              <select className="ks-select" value={formalityFilter} onChange={e => setFormalityFilter(e.target.value)}>
                <option value="all">All</option>
                {FORMALITY_OPTIONS.filter(o => o.v).map(o => <option key={o.v} value={o.v}>{o.label}</option>)}
              </select>
            </div>
            <div>
              <label className="ks-label">Tag</label>
              <select className="ks-select" value={tagFilter} onChange={e => setTagFilter(e.target.value)}>
                <option value="all">All</option>
                {allTags.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
          </div>
          {activeFilterCount > 0 && (
            <button className="ks-btn-mini" style={{ marginTop: 12 }} onClick={clearFilters}>Clear filters</button>
          )}
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="ks-card ks-empty" style={{ padding: '60px 20px' }}>
          {topLevel.length === 0 && <img src="/illus-reading.png" alt="" aria-hidden="true" style={{ width: 200, height: 200, objectFit: 'contain', display: 'block', margin: '0 auto 12px' }} />}
          <div>{topLevel.length === 0 ? 'No words yet. Add your first one above.' : 'No words match your filters.'}</div>
          {topLevel.length === 0 && onAddStarter && (
            <button className="ks-btn" style={{ marginTop: 16 }} onClick={onAddStarter}>Add a starter set of words</button>
          )}
        </div>
      ) : (
        <div className="ks-card" style={{ overflow: 'hidden' }}>
          {filtered.map((e, i) => {
            const children = childrenByParent[e.id] || [];
            const isOpen = expanded[e.id];
            return (
              <React.Fragment key={e.id}>
                <div className="ks-word-row" onClick={() => toggleExpand(e.id)} style={{ cursor: 'pointer', userSelect: 'none' }}>
                  <span className="ks-num">{String(i + 1).padStart(2, '0')}</span>
                  <span className={`ks-accent-bar ${e.status}`} />
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, minWidth: 0, overflow: 'hidden' }}>
                    <span className="ks-row-hangul">{e.hangul}</span>
                    {(hangulCounts.get(e.hangul) || 0) > 1 && (
                      <span title="Multiple entries with this word" style={{ fontSize: 10, padding: '1px 5px', borderRadius: 4, background: 'var(--amber-soft)', color: 'var(--amber)', border: '1px solid var(--amber)', fontWeight: 700, flexShrink: 0 }}>
                        ×{hangulCounts.get(e.hangul)}
                      </span>
                    )}
                    <span className="ks-row-meaning">{e.meaning}</span>
                  </div>
                  <div className="ks-row-meta">
                    {e.part_of_speech && <span className="ks-row-pos">{e.part_of_speech}</span>}
                    {e.formality && <span className="ks-formality">{FORMALITY_SHORT(e.formality)}</span>}
                    {(e.tags || []).map(t => <span key={t} className="ks-tag">{t}</span>)}
                    <button className={`ks-pill ks-pill-${e.status}`}
                      onClick={ev => { ev.stopPropagation(); cycleStatus(e); }}
                      title="Click to change status"
                      style={{ cursor: 'pointer', border: 'none', fontFamily: 'inherit', fontWeight: 600, flexShrink: 0 }}>
                      {e.status}
                    </button>
                    <SpeakButton text={e.hangul} />
                    <button className="ks-btn-icon" onClick={ev => { ev.stopPropagation(); setEditing({ word: e, children }); }} title="Edit" aria-label={`Edit ${e.hangul}`}>{editIcon}</button>
                    <button className="ks-btn-icon" onClick={ev => { ev.stopPropagation(); setConfirmDel(e); }} title="Delete" aria-label={`Delete ${e.hangul}`} style={{ color: 'var(--red)' }}>{delIcon}</button>
                    {children.length > 0 && (
                      <button className="ks-btn-icon" onClick={ev => { ev.stopPropagation(); toggleExpand(e.id); }} title={isOpen ? 'Collapse' : 'Show examples'} style={{ gap: 3, fontSize: 11, width: 'auto', padding: '0 10px' }}>
                        <span>{isOpen ? '▾' : '▸'}</span>
                        <span>{children.length}</span>
                      </button>
                    )}
                  </div>
                </div>
                {children.map(c => (
                  <div key={c.id} className={`ks-child-inline${isOpen ? ' open' : ''}`}>
                    <span style={{ color: 'var(--text-3)', fontSize: 12, flexShrink: 0 }}>↳</span>
                    <span className={`ks-accent-bar ${c.status}`} style={{ flexShrink: 0 }} />
                    <span className="ks-row-hangul child">{c.hangul}</span>
                    <SpeakButton text={c.hangul} />
                    <span className="ks-child-meaning">{c.meaning}</span>
                    {c.formality && <span className="ks-formality">{FORMALITY_SHORT(c.formality)}</span>}
                    <span className={`ks-type-pill ${c.subtype}`}>{c.subtype}</span>
                  </div>
                ))}
              </React.Fragment>
            );
          })}
        </div>
      )}

      {editing && (
        <div className="ks-modal-bg" onClick={(ev) => ev.target.classList.contains('ks-modal-bg') && setEditing(null)}>
          <div className="ks-modal">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>Edit word</h2>
              <button className="ks-btn-icon" onClick={() => setEditing(null)} aria-label="Close">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>
            <WordForm
              existing={editing}
              entries={topLevel}
              onSave={(word, children) => { onUpsertWithChildren(word, children); flash('Saved', 'success'); setEditing(null); }}
              onCancel={() => setEditing(null)}
            />
          </div>
        </div>
      )}

      {confirmDel && (
        <div className="ks-modal-bg" onClick={(ev) => ev.target.classList.contains('ks-modal-bg') && setConfirmDel(null)}>
          <div className="ks-modal" style={{ maxWidth: 420, textAlign: 'center', padding: 28 }}>
            <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 8 }}>Delete this word?</div>
            <div className="ks-kr" style={{ fontSize: 22, fontWeight: 600, marginBottom: 4 }}>{confirmDel.hangul}</div>
            <div style={{ fontSize: 13, color: 'var(--text-2)', marginBottom: 4 }}>{confirmDel.meaning}</div>
            <div style={{ fontSize: 12, color: 'var(--text-3)', marginBottom: 20 }}>
              {(childrenByParent[confirmDel.id] || []).length} attached phrases/sentences will also be deleted.
            </div>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
              <button className="ks-btn-danger" onClick={() => { onDelete(confirmDel.id); flash('Deleted', 'success'); setConfirmDel(null); }}>Yes, delete</button>
              <button className="ks-btn-ghost" onClick={() => setConfirmDel(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
