import React, { useState } from 'react';
import { needsExamples } from '../../lib/aiExamples';
import SpeakButton from '../../components/SpeakButton';
import { FORMALITY_OPTIONS, FORMALITY_SHORT, POS_OPTIONS } from '../../constants';
import { todayKey, dayKey } from '../../lib/utils';
import { srsDefaultsForStatus } from '../../lib/srs';
import { useWordFilters } from './useWordFilters';
import Illustration from '../../components/Illustration';
import '../../styles/ds-words.css';
import { EditWordModal, DeleteWordModal } from './WordModals';

// Words, new design (layout A): search + status chips, a word table, and a detail panel on the right.
const STATUS_CHIPS = [['all', 'All'], ['new', 'New'], ['learning', 'Learning'], ['reviewing', 'Reviewing'], ['mastered', 'Learned']];
const STATUS_ORDER = ['new', 'learning', 'reviewing', 'mastered'];
const STATUS_LABEL = { new: 'New', learning: 'Learning', reviewing: 'Reviewing', mastered: 'Learned' };
const DAY = 86400000;

const Icon = ({ children, size = 17 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
);
const SEARCH = <><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>;
const PANEL = <><rect x="3" y="4" width="18" height="16" rx="3" /><path d="M15 4v16" /></>;
const FILTER = <path d="M22 3H2l8 9.46V19l4 2v-8.54L22 3z" />;


function nextLabel(e) {
  if (!e.srs_next_due) return '—';
  const due = dayKey(e.srs_next_due), today = todayKey();
  if (due <= today) return 'Today';
  const days = Math.round((new Date(due) - new Date(today)) / DAY);
  if (days === 1) return 'Tomorrow';
  if (days < 7) return `In ${days} days`;
  return new Date(`${due}T00:00`).toLocaleDateString('en-US', { day: 'numeric', month: 'short' });
}


export default function BrowseDS({ topLevel, childrenByParent, todayWordIds, preset, onUpsertWithChildren, onDelete, flash, onPractise, onAddStarter, onAIExamples, aiBusy }) {
  const f = useWordFilters(topLevel, childrenByParent, todayWordIds, preset === 'today' ? 'today' : 'all');
  const [selectedId, setSelectedId] = useState(null);
  const [panelOpen, setPanelOpen] = useState(() => { try { return localStorage.getItem('nexo_words_panel') !== 'hidden'; } catch { return true; } });
  const [showFilters, setShowFilters] = useState(false);
  const [editing, setEditing] = useState(null);
  const [confirmDel, setConfirmDel] = useState(null);

  // Filters set in "More" (the status chips are visible on their own).
  const extraFilters = [f.posFilter, f.formalityFilter, f.tagFilter].filter(v => v !== 'all').length + (['weak', 'duplicate'].includes(f.statusFilter) ? 1 : 0);
  const todayOn = f.statusFilter === 'today';
  const togglePanel = () => setPanelOpen(o => { try { localStorage.setItem('nexo_words_panel', o ? 'hidden' : ''); } catch { /* storage unavailable */ } return !o; });
  const counts = Object.fromEntries(STATUS_CHIPS.map(([id]) => [id, id === 'all' ? topLevel.length : topLevel.filter(e => e.status === id).length]));
  const sel = f.filtered.find(e => e.id === selectedId) || f.filtered[0] || null;
  const selChildren = sel ? childrenByParent[sel.id] || [] : [];
  const krSize = sel ? Math.max(26, Math.min(54, Math.floor(240 / [...sel.hangul].length))) : 54;
  // Other entries with the same Korean (the "×2" mark). They can be opened, or merged into the open one.
  const twins = sel ? topLevel.filter(e => e.hangul === sel.hangul && e.id !== sel.id) : [];

  // Merging keeps the open word's status and schedule, joins the meanings and tags, moves the other
  // entry's phrases and sentences over (skipping ones already there), then deletes the other entry.
  const merge = async (other) => {
    const parts = (m) => (m || '').split(/[,;]\s*/).map(s => s.trim()).filter(Boolean);
    const meanings = [...parts(sel.meaning), ...parts(other.meaning)].filter((m, i, a) => a.findIndex(x => x.toLowerCase() === m.toLowerCase()) === i);
    const have = new Set(selChildren.map(c => c.hangul.trim()));
    const moved = (childrenByParent[other.id] || []).filter(c => !have.has(c.hangul.trim())).map(c => ({ ...c, parent_id: sel.id }));
    const word = {
      ...sel,
      meaning: meanings.join(', '),
      tags: [...new Set([...(sel.tags || []), ...(other.tags || [])])],
      notes: [sel.notes, other.notes].filter(Boolean).filter((n, i, a) => a.indexOf(n) === i).join('\n'),
      part_of_speech: sel.part_of_speech || other.part_of_speech,
    };
    await onUpsertWithChildren(word, [...selChildren, ...moved]); // first, so the moved examples aren't deleted with the other entry
    await onDelete(other.id);
    flash(`Merged into one ${sel.hangul}`, 'success');
  };

  // On a phone the panel is a sheet that opens on tap and closes back to the list; on desktop it is hidden for good.
  const closePanel = () => (window.matchMedia('(max-width: 640px)').matches ? setSelectedId(null) : togglePanel());
  const select = (e) => { setSelectedId(e.id); if (!panelOpen) togglePanel(); };
  // Clicking a status moves the word to the next one (new → learning → reviewing → learned → new).
  const cycleStatus = (entry) => {
    const next = STATUS_ORDER[(STATUS_ORDER.indexOf(entry.status) + 1) % STATUS_ORDER.length];
    onUpsertWithChildren({ ...entry, ...srsDefaultsForStatus(next) }, childrenByParent[entry.id] || []);
    flash(`${entry.hangul}: ${STATUS_LABEL[next]}`, 'success');
  };
  const StatusPill = ({ entry }) => (
    <button type="button" className={`ks-wd-status ${entry.status}`} title="Click to change status"
      aria-label={`Status: ${STATUS_LABEL[entry.status] || entry.status}. Change status`}
      onClick={ev => { ev.stopPropagation(); cycleStatus(entry); }}>
      <i />{STATUS_LABEL[entry.status] || entry.status}
    </button>
  );

  return (
    <div className={`ks-wd${panelOpen && sel ? ' with-panel' : ''}${selectedId ? ' picked' : ''}`}>
      <div className="ks-wd-main">
        {/* Search and filters stay at the top while the list scrolls. */}
        <div className="ks-wd-sticky">
        <div className="ks-wd-bar">
          <label className="ks-wd-search">
            <Icon>{SEARCH}</Icon>
            <input value={f.q} onChange={e => f.setQ(e.target.value)} placeholder="Search Korean, meaning or tag" aria-label="Search words" />
          </label>
          {/* Status chips combine: New + Learning shows both. "All" clears them. */}
          <div className="ks-wd-chips" role="group" aria-label="Status">
            {/* Today: words due today or already done today; on its own, apart from the status chips */}
            {todayWordIds?.size > 0 && (
              <button aria-pressed={todayOn} className={`ks-wd-chip${todayOn ? ' on' : ''}`} onClick={() => f.setStatusFilter(todayOn ? 'all' : 'today')}>
                Today<span>{todayWordIds.size}</span>
              </button>
            )}
            {STATUS_CHIPS.map(([id, label]) => {
              const on = id === 'all' ? f.statuses.length === 0 && !todayOn : f.statuses.includes(id);
              return (
                <button key={id} aria-pressed={on} className={`ks-wd-chip${on ? ' on' : ''}`} onClick={() => { if (id === 'all') { f.setStatuses([]); if (todayOn) f.setStatusFilter('all'); } else f.toggleStatus(id); }}>
                  {label}<span>{counts[id]}</span>
                </button>
              );
            })}
          </div>
          {/* Icon only, so the bar stays on one line; the number shows how many of these filters are on. */}
          <button className={`ks-wd-chip ks-wd-fbtn${showFilters || extraFilters ? ' on soft' : ''}`} onClick={() => setShowFilters(s => !s)} aria-expanded={showFilters}
            aria-label={`More filters${extraFilters ? ` (${extraFilters} on)` : ''}`} title="More filters: type, formality, tag, sort">
            <Icon size={17}>{FILTER}</Icon>{extraFilters > 0 && <b>{extraFilters}</b>}
          </button>
          {!panelOpen && sel && <button className="ks-td-rb" onClick={togglePanel} aria-label="Show word details" title="Show word details"><Icon size={18}>{PANEL}</Icon></button>}
        </div>

        {showFilters && (
          <div className="ks-card ks-wd-filters">
            <label><span>Type</span><select className="ks-select" value={f.posFilter} onChange={e => f.setPosFilter(e.target.value)}><option value="all">All</option>{POS_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}</select></label>
            <label><span>Formality</span><select className="ks-select" value={f.formalityFilter} onChange={e => f.setFormalityFilter(e.target.value)}><option value="all">All</option>{FORMALITY_OPTIONS.filter(o => o.v).map(o => <option key={o.v} value={o.v}>{o.label}</option>)}</select></label>
            <label><span>Tag</span><select className="ks-select" value={f.tagFilter} onChange={e => f.setTagFilter(e.target.value)}><option value="all">All</option>{f.allTags.map(t => <option key={t} value={t}>{t}</option>)}</select></label>
            <label><span>Show</span><select className="ks-select" value={['weak', 'duplicate'].includes(f.statusFilter) ? f.statusFilter : 'status'} onChange={e => f.setStatusFilter(e.target.value === 'status' ? 'all' : e.target.value)}><option value="status">By status</option><option value="weak">Weak spots</option><option value="duplicate">Same word, several meanings</option></select></label>
            <label><span>Sort</span><select className="ks-select" value={f.sortBy} onChange={e => f.setSortBy(e.target.value)}><option value="recent">Most recent</option><option value="oldest">Oldest first</option><option value="hangul">Hangul A–Z</option><option value="due">Due soonest</option></select></label>
            {f.activeFilterCount > 0 && <button className="ks-btn-ghost" onClick={f.clearFilters}>Clear filters</button>}
          </div>
        )}

        </div>

        <section className="ks-card ks-wd-table">
          <div className="ks-wd-th" aria-hidden="true"><span>Word</span><span>Meaning</span><span>Type</span><span>Status</span><span>Next</span></div>
          {f.filtered.length === 0 && (
            <div className="ks-td-empty ks-wd-empty">
              {topLevel.length ? 'No words match your filters.' : <>
                <Illustration name="idea" size={210} />
                <div>No words yet. Add your first one, or add a unit from Library.</div>
                {onAddStarter && <button className="ks-btn" onClick={onAddStarter}>Add a starter set of words</button>}
              </>}
            </div>
          )}
          {f.filtered.map(e => {
            const next = nextLabel(e);
            return (
              // The row is a plain clickable container (buttons can't be nested); the word is its keyboard control.
              <div key={e.id} className={`ks-wd-row${sel?.id === e.id ? ' on' : ''}`} onClick={() => select(e)}>
                <button type="button" className="ks-kr ks-wd-k" aria-pressed={sel?.id === e.id} onClick={ev => { ev.stopPropagation(); select(e); }}>{e.hangul}{(f.hangulCounts.get(e.hangul) || 0) > 1 && <sup title="Several entries with this word">×{f.hangulCounts.get(e.hangul)}</sup>}</button>
                <span className="ks-wd-m">{e.meaning}</span>
                <span className="ks-wd-t">{e.part_of_speech || '—'}</span>
                <StatusPill entry={e} />
                <span className={`ks-wd-n${next === 'Today' ? ' due' : ''}`}>{next}</span>
              </div>
            );
          })}
        </section>
      </div>

      {panelOpen && sel && (
        <aside className="ks-card ks-wd-panel" aria-label="Word details">
          <div className={`ks-wd-mesh ${topLevel.indexOf(sel) % 2 ? 'm3' : 'm1'}`}>
            <div className="ks-wd-mesh-top">
              <span className="ks-wd-badge">Word details</span>
              <button className="ks-wd-glassbtn" onClick={closePanel} aria-label="Hide panel" title="Hide panel"><Icon size={17}>{PANEL}</Icon></button>
            </div>
            <div className="ks-td-glass ks-wd-glass">
              <div className="ks-kr ks-wd-big" style={{ fontSize: krSize }}>{sel.hangul}</div>
              <SpeakButton text={sel.hangul} />
            </div>
          </div>
          <div className="ks-wd-body">
            <div className="ks-wd-meaning">{sel.meaning}</div>
            <div className="ks-wd-tags">
              {sel.part_of_speech && <span className="ks-td-tag">{sel.part_of_speech}</span>}
              {sel.formality && <span className="ks-td-tag">{FORMALITY_SHORT(sel.formality)}</span>}
              <StatusPill entry={sel} />
              <span className="ks-td-tag">Next: {nextLabel(sel)}</span>
              {(sel.tags || []).map(t => <span key={t} className="ks-td-tag">{t}</span>)}
            </div>
            {sel.notes && <div className="ks-wd-notes">{sel.notes}</div>}
            {twins.length > 0 && (
              <div className="ks-wd-twins">
                <span className="ks-td-lbl">Also saved as</span>
                {twins.map(t => (
                  <div key={t.id} className="ks-wd-twin">
                    <button className="ks-wd-twin-m" onClick={() => setSelectedId(t.id)} title="Open this entry">
                      {t.meaning || '—'}<small>{(childrenByParent[t.id] || []).length} examples · {STATUS_LABEL[t.status] || t.status}</small>
                    </button>
                    <button className="ks-wd-twin-b" onClick={() => merge(t)} title={`Move its meaning, tags and examples into this ${sel.hangul}, then remove it`}>Merge here</button>
                    <button className="ks-wd-del" onClick={() => setConfirmDel(t)} aria-label={`Delete the other ${t.hangul}: ${t.meaning}`} title="Delete this entry">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" /></svg>
                    </button>
                  </div>
                ))}
              </div>
            )}
            <div>
              <div className="ks-wd-exhead">
                <span className="ks-td-lbl">Examples · {selChildren.length}</span>
                {onAIExamples && needsExamples(sel, selChildren) && (
                  <button className="ks-wd-aiex" onClick={() => onAIExamples(sel)} disabled={aiBusy} title="AI writes a phrase and two sentences with this word">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" aria-hidden="true"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z" /></svg>
                    {aiBusy ? 'Writing…' : 'Add with AI'}
                  </button>
                )}
              </div>
              {selChildren.length === 0 && <div className="ks-wd-noex">No phrases or sentences yet. Add some with Edit{onAIExamples ? ', or with AI' : ''}.</div>}
              {selChildren.map(c => (
                <div key={c.id} className="ks-wd-ex">
                  <div><div className="ks-kr ks-wd-ex-k">{c.hangul}</div><div className="ks-wd-ex-e">{c.meaning}</div></div>
                  <SpeakButton text={c.hangul} />
                </div>
              ))}
            </div>
            <div className="ks-wd-actions">
              <button className="ks-wd-del" onClick={() => setConfirmDel(sel)} aria-label={`Delete ${sel.hangul}`} title="Delete word">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" /></svg>
              </button>
              <button className="ks-btn-ghost" onClick={() => setEditing({ word: sel, children: selChildren })}>Edit</button>
              <button className="ks-btn" onClick={() => onPractise?.([sel, ...selChildren])}>Practise</button>
            </div>
          </div>
        </aside>
      )}

      {editing && (
        <EditWordModal
          editing={editing} topLevel={topLevel}
          onSave={(word, children) => { onUpsertWithChildren(word, children); flash('Saved', 'success'); setEditing(null); }}
          onAskDelete={(word) => { setConfirmDel(word); setEditing(null); }}
          onClose={() => setEditing(null)}
        />
      )}
      {confirmDel && (
        <DeleteWordModal
          word={confirmDel} childCount={(childrenByParent[confirmDel.id] || []).length}
          onConfirm={() => { onDelete(confirmDel.id); flash('Deleted', 'success'); setConfirmDel(null); }}
          onClose={() => setConfirmDel(null)}
        />
      )}
    </div>
  );
}
