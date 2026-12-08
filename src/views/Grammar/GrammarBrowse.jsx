import React, { useState, useMemo, useRef } from 'react';
import GrammarForm from './GrammarForm';
import { GRAMMAR_TYPE_OPTIONS, GRAMMAR_LEVEL_OPTIONS } from '../../constants';
import SpeakButton from '../../components/SpeakButton';
import { useAISettings } from '../../hooks/useAISettings';
import { useLanguage } from '../../contexts/LanguageContext';
import { explainGrammar } from '../../lib/ai';

const editIcon = <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>;
const delIcon = <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-2 14a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2L5 6"/></svg>;

export default function GrammarBrowse({ patterns, onUpdate, onDelete }) {
  const { apiKey, provider } = useAISettings();
  const { language } = useLanguage();
  const explainCache = useRef({});
  const [q, setQ] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [levelFilter, setLevelFilter] = useState('all');
  const allTypeOptions = useMemo(() => {
    const fromData = [...new Set(patterns.map(p => p.type).filter(Boolean))];
    return [...new Set([...GRAMMAR_TYPE_OPTIONS, ...fromData])];
  }, [patterns]);
  const [editing, setEditing] = useState(null);
  const [confirmDel, setConfirmDel] = useState(null);
  const [expanded, setExpanded] = useState({});
  const [explanations, setExplanations] = useState({});
  const [explainLoading, setExplainLoading] = useState({});
  const [explainErrors, setExplainErrors] = useState({});

  const filtered = useMemo(() => {
    const qq = q.trim().toLowerCase();
    return patterns.filter(p => {
      if (typeFilter !== 'all' && p.type !== typeFilter) return false;
      if (levelFilter !== 'all' && p.level !== levelFilter) return false;
      if (!qq) return true;
      return p.pattern.toLowerCase().includes(qq) || p.meaning.toLowerCase().includes(qq) || (p.notes || '').toLowerCase().includes(qq);
    }).sort((a, b) => new Date(b.date_added) - new Date(a.date_added));
  }, [patterns, q, typeFilter, levelFilter]);

  const toggleExpand = (id) => setExpanded(e => ({ ...e, [id]: !e[id] }));

  const handleExplain = async (p) => {
    if (explainCache.current[p.id]) {
      setExplanations(prev => ({ ...prev, [p.id]: explainCache.current[p.id] }));
      return;
    }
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

  return (
    <div>
      <div style={{ display: 'flex', gap: 10, marginBottom: 12, flexWrap: 'wrap' }}>
        <input className="ks-input ks-search" style={{ flex: 1, minWidth: 200 }}
          placeholder="Search patterns, meanings…" value={q} onChange={e => setQ(e.target.value)} />
        <select className="ks-select" style={{ width: 'auto' }} value={typeFilter} onChange={e => setTypeFilter(e.target.value)}>
          <option value="all">All types</option>
          {allTypeOptions.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        <select className="ks-select" style={{ width: 'auto' }} value={levelFilter} onChange={e => setLevelFilter(e.target.value)}>
          <option value="all">All levels</option>
          {GRAMMAR_LEVEL_OPTIONS.map(l => <option key={l} value={l}>{l}</option>)}
        </select>
      </div>

      {filtered.length === 0 && (
        <div className="ks-card ks-empty" style={{ padding: '60px 20px' }}>
          {patterns.length === 0 && <img src="/illus-speaking.png" alt="" aria-hidden="true" style={{ width: 180, height: 180, objectFit: 'contain', display: 'block', margin: '0 auto 12px' }} />}
          <div>{patterns.length === 0 ? 'No grammar patterns yet. Add your first one above.' : 'No patterns match your filters.'}</div>
        </div>
      )}

      {filtered.map(p => (
        <div key={p.id} className="ks-card" style={{ marginBottom: 8, padding: '14px 16px' }}>
          <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
            <div style={{ flex: 1, cursor: 'pointer' }} onClick={() => toggleExpand(p.id)}>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center', marginBottom: 4 }}>
                <span style={{ fontSize: 17, fontWeight: 700 }}>{p.pattern}</span>
                <span className={`ks-type-pill ${p.type?.replace(/[\s-]/g, '_')}`}>{p.type}</span>
                <span className={`ks-level-pill ${p.level}`}>{p.level}</span>
                {p.image_url && <span style={{ fontSize: 11, color: 'var(--text-3)' }}>📷</span>}
                {(p.conversation || []).length >= 2 && <span style={{ fontSize: 11, color: 'var(--text-3)' }}>💬</span>}
              </div>
              <div style={{ fontSize: 13, color: 'var(--text-2)', lineHeight: 1.5 }}>{p.meaning}</div>
            </div>
            <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
              <button className="ks-btn-icon" onClick={() => setEditing(p)} title="Edit" aria-label={`Edit ${p.pattern}`}>{editIcon}</button>
              <button className="ks-btn-icon danger" onClick={() => setConfirmDel(p)} title="Delete" aria-label={`Delete ${p.pattern}`}>{delIcon}</button>
            </div>
          </div>

          {expanded[p.id] && (
            <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--border)' }}>
              {p.notes && (
                <div style={{ fontSize: 13, color: 'var(--text-2)', marginBottom: 10, lineHeight: 1.6 }}>{p.notes}</div>
              )}
              {p.side_notes && (
                <div style={{ fontSize: 12, color: 'var(--text-3)', fontStyle: 'italic', marginBottom: 10, padding: '8px 12px', background: 'var(--surface-2)', borderRadius: 6, lineHeight: 1.5, borderLeft: '3px solid var(--accent)' }}>
                  {p.side_notes}
                </div>
              )}
              {(p.examples || []).map((ex, i) => (
                <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', marginBottom: 6, fontSize: 13 }}>
                  <SpeakButton text={ex.korean} size="sm" />
                  <div>
                    <span className="ks-kr" style={{ fontWeight: 600 }}>{ex.korean}</span>
                    <span style={{ color: 'var(--text-3)', marginLeft: 8 }}>— {ex.english}</span>
                    {ex.targetText && <span style={{ color: 'var(--accent)', fontSize: 11, fontWeight: 600, marginLeft: 6 }}>[{ex.targetText}]</span>}
                  </div>
                </div>
              ))}
              {(p.conversation || []).length >= 2 && (
                <div style={{ marginTop: 10, padding: '10px 14px', background: 'var(--surface-2)', borderRadius: 8 }}>
                  <div style={{ fontSize: 11, color: 'var(--text-3)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8 }}>Conversation</div>
                  {p.conversation.map((line, i) => (
                    <div key={i} style={{ display: 'flex', gap: 8, marginBottom: 6, alignItems: 'flex-start' }}>
                      <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--accent)', minWidth: 20 }}>{line.speaker}:</span>
                      <span className="ks-kr" style={{ fontSize: 14, lineHeight: 1.5 }}>{line.text}</span>
                      <SpeakButton text={line.text} size="sm" />
                    </div>
                  ))}
                </div>
              )}
              {p.image_url && (
                <img src={p.image_url} alt="" onError={e => { e.target.style.display = 'none'; }}
                  style={{ marginTop: 10, maxHeight: 180, maxWidth: '100%', borderRadius: 8, objectFit: 'contain', display: 'block' }} />
              )}

              {apiKey && (
                <div style={{ marginTop: 12, paddingTop: 10, borderTop: '1px solid var(--border)' }}>
                  {explanations[p.id] ? (
                    <div>
                      <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 6 }}>AI Explanation</div>
                      <div style={{ fontSize: 13, color: 'var(--text-2)', lineHeight: 1.7, padding: '10px 14px', background: 'var(--surface-2)', borderRadius: 8 }}>
                        {explanations[p.id]}
                      </div>
                      <button className="ks-btn-mini" style={{ marginTop: 8 }}
                        onClick={() => { delete explainCache.current[p.id]; setExplanations(prev => { const n = {...prev}; delete n[p.id]; return n; }); }}>
                        Refresh
                      </button>
                    </div>
                  ) : (
                    <div>
                      {explainErrors[p.id] && (
                        <div style={{ fontSize: 12, color: 'var(--red)', marginBottom: 6 }}>{explainErrors[p.id]}</div>
                      )}
                      {explainLoading[p.id] ? (
                        <div aria-label="Loading explanation" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                          {[80, 95, 65].map((w, i) => (
                            <div key={i} style={{ height: 10, borderRadius: 4, background: 'var(--border)', width: `${w}%`, animation: 'ks-blink 1.2s ease-in-out infinite', animationDelay: `${i * 0.15}s` }} />
                          ))}
                        </div>
                      ) : (
                        <button className="ks-btn-mini" onClick={() => handleExplain(p)}>
                          ✨ Explain with AI
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      ))}

      {editing && (
        <div className="ks-modal-bg" onClick={e => e.target === e.currentTarget && setEditing(null)}>
          <div className="ks-modal">
            <GrammarForm existing={editing} onSave={updated => { onUpdate(updated.id, updated); setEditing(null); }} onCancel={() => setEditing(null)} />
          </div>
        </div>
      )}

      {confirmDel && (
        <div className="ks-modal-bg" onClick={e => e.target === e.currentTarget && setConfirmDel(null)}>
          <div className="ks-modal" style={{ maxWidth: 360, padding: 28 }}>
            <p style={{ margin: '0 0 16px' }}>Delete <strong>{confirmDel.pattern}</strong>?</p>
            <div style={{ display: 'flex', gap: 10 }}>
              <button className="ks-btn" style={{ background: 'var(--red)', borderColor: 'var(--red)' }}
                onClick={() => { onDelete(confirmDel.id); setConfirmDel(null); }}>Delete</button>
              <button className="ks-btn-ghost" onClick={() => setConfirmDel(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
