import React, { useState } from 'react';
import Field from '../../components/ui/Field';
import { createGrammarPattern } from '../../lib/srs';
import { parseTags } from '../../lib/parsers';
import { GRAMMAR_TYPE_OPTIONS, GRAMMAR_LEVEL_OPTIONS } from '../../constants';
import { useLanguage } from '../../contexts/LanguageContext';

const delIcon = (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="3 6 5 6 21 6"/><path d="M19 6l-2 14a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2L5 6"/>
  </svg>
);

export default function GrammarForm({ existing, onSave, onCancel, onDelete }) {
  const { language } = useLanguage();
  const isEdit = !!existing;
  const [pattern, setPattern] = useState(existing?.pattern || '');
  const [meaning, setMeaning] = useState(existing?.meaning || '');
  const typeOptions = [...GRAMMAR_TYPE_OPTIONS];
  if (existing?.type && !typeOptions.includes(existing.type)) typeOptions.unshift(existing.type);
  const [type, setType] = useState(existing?.type || 'connector');
  const [level, setLevel] = useState(existing?.level || 'beginner');
  const [notes, setNotes] = useState(existing?.notes || '');
  const [sideNotes, setSideNotes] = useState(existing?.side_notes || '');
  const [imageUrl, setImageUrl] = useState(existing?.image_url || '');
  const [tagsStr, setTagsStr] = useState((existing?.tags || []).join(', '));
  const [examples, setExamples] = useState((existing?.examples || []).map(e => ({ ...e })));
  const [conversation, setConversation] = useState((existing?.conversation || []).map(l => ({ ...l })));

  const addExample = () => setExamples(a => [...a, { korean: '', english: '', targetText: '' }]);
  const updExample = (i, p) => setExamples(a => a.map((e, j) => j === i ? { ...e, ...p } : e));
  const delExample = (i) => setExamples(a => a.filter((_, j) => j !== i));

  const addConvLine = () => setConversation(a => [...a, { speaker: a.length % 2 === 0 ? 'A' : 'B', text: '' }]);
  const updConvLine = (i, p) => setConversation(a => a.map((l, j) => j === i ? { ...l, ...p } : l));
  const delConvLine = (i) => setConversation(a => a.filter((_, j) => j !== i));

  const save = () => {
    if (!pattern.trim()) return;
    const cleanExamples = examples.filter(e => e.korean.trim()).map(e => ({
      korean: e.korean.trim(), english: e.english.trim(), targetText: e.targetText.trim(),
    }));
    const cleanConv = conversation.filter(l => l.text.trim()).map(l => ({ speaker: l.speaker, text: l.text.trim() }));
    const base = {
      pattern: pattern.trim(), meaning: meaning.trim(), type, level,
      notes: notes.trim(), side_notes: sideNotes.trim(), image_url: imageUrl.trim(),
      tags: parseTags(tagsStr), examples: cleanExamples, conversation: cleanConv,
    };
    onSave(isEdit ? { ...existing, ...base } : createGrammarPattern(base));
  };

  // Dialogues from Library books use names as speakers; keep them selectable next to A and B.
  const speakers = [...new Set(['A', 'B', ...conversation.map(l => l.speaker).filter(Boolean)])];

  return (
    <div className="ks-gr-form">
      <div className="ks-gr-form-head">
        <h2>{isEdit ? 'Edit pattern' : 'Add a pattern'}</h2>
        <div className="ks-gr-form-tools">
          {isEdit && onDelete && <button className="ks-btn-ghost ks-gr-del" onClick={onDelete}>{delIcon} Delete</button>}
          {onCancel && (
            <button className="ks-btn-icon" onClick={onCancel} aria-label="Close">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </button>
          )}
        </div>
      </div>
      <div className="ks-gr-form-grid">
        <Field label="Pattern">
          <input className="ks-input" value={pattern} onChange={e => setPattern(e.target.value)} placeholder="-아/어서" />
        </Field>
        <Field label="Meaning (English)">
          <input className="ks-input" value={meaning} onChange={e => setMeaning(e.target.value)} placeholder="because / and then" />
        </Field>
        <Field label="Type">
          <select className="ks-select" value={type} onChange={e => setType(e.target.value)}>
            {typeOptions.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </Field>
        <Field label="Level">
          <select className="ks-select" value={level} onChange={e => setLevel(e.target.value)}>
            {GRAMMAR_LEVEL_OPTIONS.map(l => <option key={l} value={l}>{l}</option>)}
          </select>
        </Field>
      </div>

      <div style={{ marginTop: 14 }}>
        <Field label="Explanation — how and when to use this pattern">
          <textarea className="ks-textarea" value={notes} onChange={e => setNotes(e.target.value)}
            style={{ minHeight: 100 }} placeholder="Explain the rule, when to use it, how it forms…" />
        </Field>
      </div>

      <div style={{ marginTop: 14 }}>
        <Field label="Side notes — exceptions, nuances, common mistakes">
          <textarea className="ks-textarea" value={sideNotes} onChange={e => setSideNotes(e.target.value)}
            style={{ minHeight: 70 }} placeholder="Edge cases, things to watch out for…" />
        </Field>
      </div>

      <div style={{ marginTop: 14 }}>
        <Field label="Image URL (optional — paste a link for visual context)">
          <input className="ks-input" value={imageUrl} onChange={e => setImageUrl(e.target.value)} placeholder="https://…" />
        </Field>
        {imageUrl.trim() && (
          <img src={imageUrl.trim()} alt="" onError={e => { e.target.style.display = 'none'; }}
            style={{ marginTop: 8, maxHeight: 160, maxWidth: '100%', borderRadius: 8, objectFit: 'contain', display: 'block' }} />
        )}
      </div>

      <div className="ks-children-section">
        <div className="ks-children-header">
          <div className="title">Examples ({examples.length})</div>
          <button className="ks-btn-mini" onClick={addExample}>Add example</button>
        </div>
        {examples.length === 0 && (
          <div style={{ fontSize: 12, color: 'var(--text-3)', fontStyle: 'italic' }}>
            Add sentences using this pattern. "Target text" is the exact grammar form to blank in practice (e.g. 해서 for -아/어서).
          </div>
        )}
        {examples.map((ex, i) => (
          <div key={i} style={{ display: 'grid', gap: 8, marginBottom: 10 }}>
            <div className="ks-gr-exrow">
              <input className="ks-input ks-kr-input" placeholder={`${language} sentence`} value={ex.korean}
                onChange={e => updExample(i, { korean: e.target.value })} lang="ko" />
              <input className="ks-input" placeholder="English translation" value={ex.english}
                onChange={e => updExample(i, { english: e.target.value })} />
              <button className="ks-btn-icon danger" onClick={() => delExample(i)} title="Remove">{delIcon}</button>
            </div>
            <input className="ks-input" style={{ fontSize: 13 }} placeholder="Target text for practice (e.g. 해서)" value={ex.targetText}
              onChange={e => updExample(i, { targetText: e.target.value })} />
          </div>
        ))}
      </div>

      <div className="ks-children-section">
        <div className="ks-children-header">
          <div className="title">Conversation example ({conversation.length} lines)</div>
          <button className="ks-btn-mini" onClick={addConvLine}>Add line</button>
        </div>
        {conversation.length === 0 ? (
          <div style={{ fontSize: 12, color: 'var(--text-3)', fontStyle: 'italic' }}>
            Optional: add a short dialogue showing this pattern. The last line is used for "complete the conversation" practice.
          </div>
        ) : conversation.map((line, i) => (
          <div key={i} style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8 }}>
            <select className="ks-select" style={{ width: 'auto', minWidth: 64, flexShrink: 0 }} value={line.speaker}
              onChange={e => updConvLine(i, { speaker: e.target.value })} aria-label="Speaker">
              {speakers.map(sp => <option key={sp} value={sp}>{sp}</option>)}
            </select>
            <input className="ks-input ks-kr-input" style={{ flex: 1 }} placeholder={`${language} sentence`} value={line.text}
              onChange={e => updConvLine(i, { text: e.target.value })} lang="ko" />
            <button className="ks-btn-icon danger" onClick={() => delConvLine(i)} title="Remove">{delIcon}</button>
          </div>
        ))}
      </div>

      <div style={{ marginTop: 14 }}>
        <Field label="Tags (comma-separated)">
          <input className="ks-input" value={tagsStr} onChange={e => setTagsStr(e.target.value)} placeholder="TOPIK1, conditional" />
        </Field>
      </div>

      <div className="ks-gr-form-foot">
        <button className="ks-btn" onClick={save} disabled={!pattern.trim()}>
          {isEdit ? 'Save changes' : 'Save pattern'}
        </button>
        {onCancel && <button className="ks-btn-ghost" onClick={onCancel}>Cancel</button>}
      </div>
    </div>
  );
}
