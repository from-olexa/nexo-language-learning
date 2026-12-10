import React, { useState, useMemo, useRef } from 'react';
import GrammarForm from './GrammarForm';
import { GRAMMAR_TYPE_OPTIONS, GRAMMAR_LEVEL_OPTIONS } from '../../constants';
import SpeakButton from '../../components/SpeakButton';
import Illustration from '../../components/Illustration';
import { useAISettings } from '../../hooks/useAISettings';
import { useLanguage } from '../../contexts/LanguageContext';
import { explainGrammar } from '../../lib/ai';

// Grammar, new design (layout A): patterns grouped by level in a table, and a detail panel on the right
// (the sibling of the Words screen). Practising a pattern runs the grammar sessions on that pattern only.
const LEVEL_LABEL = { beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced' };

const Icon = ({ children, size = 17 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
);
const SEARCH = <><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>;
const PANEL = <><rect x="3" y="4" width="18" height="16" rx="3" /><path d="M15 4v16" /></>;

// A pattern can be practised (fill in the blank) once an example marks its target text,
// and that text appears in the sentence.
export function practiceModeFor(p) {
  return (p.examples || []).some(ex => ex.targetText && ex.korean.includes(ex.targetText)) ? 'fill' : null;
}

export default function GrammarBrowse({ patterns, onUpdate, onDelete, onPractise }) {
  const { apiKey, provider } = useAISettings();
  const { language } = useLanguage();
  const explainCache = useRef({});
  const [q, setQ] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [levelFilter, setLevelFilter] = useState('all');
  const [selectedId, setSelectedId] = useState(null);
  const [panelOpen, setPanelOpen] = useState(() => { try { return localStorage.getItem('nexo_grammar_panel') !== 'hidden'; } catch { return true; } });
  const [editing, setEditing] = useState(null);
  const [confirmDel, setConfirmDel] = useState(null);
  const [explanations, setExplanations] = useState({});
  const [explainLoading, setExplainLoading] = useState({});
  const [explainErrors, setExplainErrors] = useState({});

  const allTypeOptions = useMemo(() => {
    const fromData = [...new Set(patterns.map(p => p.type).filter(Boolean))];
    return [...new Set([...GRAMMAR_TYPE_OPTIONS, ...fromData])];
  }, [patterns]);

  const filtered = useMemo(() => {
    const qq = q.trim().toLowerCase();
    return patterns.filter(p => {
      if (typeFilter !== 'all' && p.type !== typeFilter) return false;
      if (levelFilter !== 'all' && p.level !== levelFilter) return false;
      if (!qq) return true;
      return p.pattern.toLowerCase().includes(qq) || (p.meaning || '').toLowerCase().includes(qq) || (p.notes || '').toLowerCase().includes(qq)
        || (p.tags || []).some(t => t.toLowerCase().includes(qq)) || (p.examples || []).some(ex => ex.korean.toLowerCase().includes(qq));
    }).sort((a, b) => new Date(a.date_added) - new Date(b.date_added));
  }, [patterns, q, typeFilter, levelFilter]);

  // Table groups in level order; levels outside the usual three go last under their own name.
  const groups = useMemo(() => {
    const order = [...GRAMMAR_LEVEL_OPTIONS, ...new Set(filtered.map(p => p.level || 'other').filter(l => !GRAMMAR_LEVEL_OPTIONS.includes(l)))];
    return order.map(level => [level, filtered.filter(p => (p.level || 'other') === level)]).filter(([, list]) => list.length);
  }, [filtered]);

  const levelCounts = Object.fromEntries([['all', patterns.length], ...GRAMMAR_LEVEL_OPTIONS.map(l => [l, patterns.filter(p => p.level === l).length])]);
  // Nothing is selected when the screen opens; the panel invites a pick instead.
  const sel = filtered.find(p => p.id === selectedId) || null;
  const togglePanel = () => setPanelOpen(o => { try { localStorage.setItem('nexo_grammar_panel', o ? 'hidden' : ''); } catch { /* storage unavailable */ } return !o; });
  const select = (p) => { setSelectedId(p.id); if (!panelOpen) togglePanel(); };

  const handleExplain = async (p) => {
    if (explainCache.current[p.id]) { setExplanations(prev => ({ ...prev, [p.id]: explainCache.current[p.id] })); return; }
    setExplainLoading(prev => ({ ...prev, [p.id]: true }));
    setExplainErrors(prev => ({ ...prev, [p.id]: '' }));
    try {
      const explanation = await explainGrammar(provider, apiKey, language, p.pattern, p.meaning);
      explainCache.current[p.id] = explanation;
      setExplanations(prev => ({ ...prev, [p.id]: explanation }));
    } catch (e) {
      setExplainErrors(prev => ({ ...prev, [p.id]: e.message }));
    } finally {
      setExplainLoading(prev => ({ ...prev, [p.id]: false }));
    }
  };

  if (patterns.length === 0) {
    return (
      <div className="ks-card ks-gr-empty">
        <Illustration name="speaking" size={180} />
        <h3>No grammar patterns yet</h3>
        <p>Add your first pattern, or open a unit in Library and press "Add to Grammar".</p>
      </div>
    );
  }

  const selMode = sel ? practiceModeFor(sel) : null;
  const selExamples = sel?.examples || [];
  const formTiles = sel ? [
    sel.type && ['Type', sel.type],
    selExamples.find(ex => ex.targetText) && ['In a sentence', selExamples.find(ex => ex.targetText).targetText],
    !selExamples.find(ex => ex.targetText) && selExamples[0] && ['Example', selExamples[0].korean],
  ].filter(Boolean).slice(0, 2) : [];

  return (
    <div className={`ks-gr${panelOpen ? ' with-panel' : ''}`}>
      <div className="ks-gr-main">
        {/* Search and filters stay at the top while the list scrolls. */}
        <div className="ks-gr-sticky">
        <div className="ks-wd-bar">
          <label className="ks-wd-search">
            <Icon>{SEARCH}</Icon>
            <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search patterns, meanings, examples" aria-label="Search grammar patterns" />
          </label>
          <div className="ks-wd-chips" role="tablist" aria-label="Level">
            {[['all', 'All'], ...GRAMMAR_LEVEL_OPTIONS.filter(l => levelCounts[l] || levelFilter === l).map(l => [l, LEVEL_LABEL[l]])].map(([id, label]) => (
              <button key={id} role="tab" aria-selected={levelFilter === id} className={`ks-wd-chip${levelFilter === id ? ' on' : ''}`} onClick={() => setLevelFilter(id)}>
                {label}<span>{levelCounts[id]}</span>
              </button>
            ))}
          </div>
          <select className="ks-select ks-gr-type" value={typeFilter} onChange={e => setTypeFilter(e.target.value)} aria-label="Type">
            <option value="all">All types</option>
            {allTypeOptions.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
          {!panelOpen && <button className="ks-td-rb" onClick={togglePanel} aria-label="Show pattern details" title="Show pattern details"><Icon size={18}>{PANEL}</Icon></button>}
        </div>
        </div>

        <section className="ks-card ks-gr-table">
          {filtered.length === 0 && <div className="ks-gr-none">No patterns match your filters.</div>}
          {groups.map(([level, list]) => (
            <div key={level} className="ks-gr-group">
              <h3 className={`ks-gr-level ks-dots lv-${level}`}>
                <span>{LEVEL_LABEL[level] || level}</span>
                <span className="ks-gr-level-n">{list.length} {list.length === 1 ? 'pattern' : 'patterns'}</span>
              </h3>
              {list.map(p => (
                <button key={p.id} className={`ks-gr-row${sel?.id === p.id ? ' on' : ''}`} onClick={() => select(p)} aria-pressed={sel?.id === p.id}>
                  <span className="ks-kr ks-gr-p">{p.pattern}</span>
                  <span className="ks-gr-m">{p.meaning}</span>
                  <span className="ks-kr ks-gr-ex">{p.examples?.[0]?.korean || ''}</span>
                  <span className="ks-gr-n">{(p.examples || []).length} ex.</span>
                </button>
              ))}
            </div>
          ))}
        </section>
      </div>

      {panelOpen && !sel && (
        <aside className="ks-card ks-wd-panel ks-gr-panel ks-gr-pick" aria-label="Pattern details">
          <div className="ks-wd-mesh-top">
            <span />
            <button className="ks-td-rb" onClick={togglePanel} aria-label="Hide panel" title="Hide panel"><Icon size={17}>{PANEL}</Icon></button>
          </div>
          <div className="ks-gr-pick-body">
            <h3>Pick a pattern</h3>
            <p>Choose a pattern on the left to see how it forms, its examples and notes, and to practise it.</p>
            <p className="ks-gr-pick-n">{filtered.length} {filtered.length === 1 ? 'pattern' : 'patterns'} in the list</p>
          </div>
        </aside>
      )}

      {panelOpen && sel && (
        <aside className="ks-card ks-wd-panel ks-gr-panel" aria-label="Pattern details">
          <div className={`ks-wd-mesh ks-dots ${patterns.indexOf(sel) % 2 ? 'm3' : 'm1'}`}>
            <div className="ks-wd-mesh-top">
              <span className="ks-wd-badge">{LEVEL_LABEL[sel.level] || sel.level || 'Pattern'}</span>
              <button className="ks-wd-glassbtn" onClick={togglePanel} aria-label="Hide panel" title="Hide panel"><Icon size={17}>{PANEL}</Icon></button>
            </div>
            <div className="ks-td-glass ks-gr-glass">
              <div className="ks-kr ks-gr-big" style={{ fontSize: Math.max(24, Math.min(44, Math.floor(280 / Math.max(4, [...sel.pattern].length)))) }}>{sel.pattern}</div>
              {sel.meaning && <div className="ks-gr-glass-m">{sel.meaning}</div>}
            </div>
          </div>

          <div className="ks-wd-body">
            {formTiles.length > 0 && (
              <div>
                <span className="ks-td-lbl">How to form it</span>
                <div className="ks-gr-tiles">
                  {formTiles.map(([label, value]) => (
                    <div key={label} className="ks-gr-tile"><span>{label}</span><b className="ks-kr">{value}</b></div>
                  ))}
                </div>
              </div>
            )}
            {sel.notes && <div className="ks-gr-notes">{sel.notes}</div>}
            {sel.side_notes && <div className="ks-gr-side ks-kr">{sel.side_notes}</div>}
            {sel.image_url && <img className="ks-gr-img" src={sel.image_url} alt="" onError={e => { e.target.style.display = 'none'; }} />}

            <div className="ks-gr-list">
              <span className="ks-td-lbl">Examples · {selExamples.length}</span>
              {selExamples.length === 0 && <div className="ks-wd-noex">No examples yet. Add some with Edit.</div>}
              {selExamples.map((ex, i) => (
                <div key={i} className="ks-wd-ex">
                  <div>
                    <div className="ks-kr ks-wd-ex-k">{ex.korean}</div>
                    {ex.english && <div className="ks-wd-ex-e">{ex.english}</div>}
                  </div>
                  <SpeakButton text={ex.korean} />
                </div>
              ))}
            </div>

            {(sel.conversation || []).length > 0 && (
              <div className="ks-gr-list">
                <span className="ks-td-lbl">Conversation</span>
                <div className="ks-gr-conv">
                  {sel.conversation.map((line, i) => (
                    <div key={i}><b className="ks-kr">{line.speaker}</b><span className="ks-kr">{line.text}</span><SpeakButton text={line.text} /></div>
                  ))}
                </div>
              </div>
            )}

            {(sel.tags || []).length > 0 && <div className="ks-wd-tags">{sel.tags.map(t => <span key={t} className="ks-td-tag">{t}</span>)}</div>}

            {apiKey && (
              <div className="ks-gr-ai">
                {explanations[sel.id] ? (
                  <>
                    <span className="ks-td-lbl">AI explanation</span>
                    <div className="ks-gr-ai-text">{explanations[sel.id]}</div>
                    <button className="ks-gr-link" onClick={() => { delete explainCache.current[sel.id]; setExplanations(prev => { const n = { ...prev }; delete n[sel.id]; return n; }); }}>Refresh</button>
                  </>
                ) : explainLoading[sel.id] ? (
                  <div className="ks-gr-skel" aria-label="Loading explanation">{[80, 95, 65].map((w, i) => <i key={i} style={{ width: `${w}%`, animationDelay: `${i * 0.15}s` }} />)}</div>
                ) : (
                  <>
                    {explainErrors[sel.id] && <div className="ks-gr-err">{explainErrors[sel.id]}</div>}
                    <button className="ks-gr-link" onClick={() => handleExplain(sel)}>Explain with AI</button>
                  </>
                )}
              </div>
            )}

            {!selMode && (
              <div className="ks-gr-hint">
                To practise this pattern, open Edit and add an example sentence with its <b>target text</b>: the part
                that uses the pattern (for 비가 와서 추워요, the target text is 와서). Practice hides it as the blank to fill in.
              </div>
            )}
            <div className="ks-wd-actions">
              <button className="ks-btn-ghost" onClick={() => setEditing(sel)}>Edit</button>
              <button className="ks-btn" disabled={!selMode} onClick={() => onPractise(sel, selMode)}>
                Practise pattern
              </button>
            </div>
          </div>
        </aside>
      )}

      {editing && (
        <div className="ks-modal-bg" onClick={e => e.target === e.currentTarget && setEditing(null)}>
          <div className="ks-modal ks-gr-modal">
            <GrammarForm
              existing={editing}
              onSave={updated => { onUpdate(updated.id, updated); setEditing(null); }}
              onCancel={() => setEditing(null)}
              onDelete={() => { setConfirmDel(editing); setEditing(null); }}
            />
          </div>
        </div>
      )}

      {confirmDel && (
        <div className="ks-modal-bg" onClick={e => e.target === e.currentTarget && setConfirmDel(null)}>
          <div className="ks-modal" style={{ maxWidth: 400, padding: 28, textAlign: 'center' }}>
            <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 8 }}>Delete this pattern?</div>
            <div className="ks-kr" style={{ fontSize: 22, fontWeight: 600, marginBottom: 20 }}>{confirmDel.pattern}</div>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
              <button className="ks-btn-danger" onClick={() => { onDelete(confirmDel.id); setConfirmDel(null); }}>Yes, delete</button>
              <button className="ks-btn-ghost" onClick={() => setConfirmDel(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
