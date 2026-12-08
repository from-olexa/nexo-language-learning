import React, { useState, useEffect, useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db/database';
import Field from '../../components/ui/Field';
import { createEntry, srsDefaultsForStatus } from '../../lib/srs';
import { uuid } from '../../lib/utils';
import { FORMALITY_OPTIONS, POS_OPTIONS } from '../../constants';

const STATUS_OPTIONS = ['new', 'learning', 'reviewing', 'mastered'];
const SUBTYPE_OPTIONS = ['phrase', 'sentence', 'conjugation'];

const blankRow = () => ({ key: uuid(), record: null, subtype: 'phrase', hangul: '', meaning: '' });

// Add / edit a word together with its attached phrases, sentences and conjugations.
// Children keep their SRS state when the word is edited (matched by existing record).
export default function WordForm({ existing, prefillHangul = '', entries = [], onSave, onCancel }) {
  const [form, setForm] = useState({
    hangul: existing?.hangul ?? prefillHangul,
    meaning: existing?.meaning ?? '',
    part_of_speech: existing?.part_of_speech ?? '',
    formality: existing?.formality ?? '',
    status: existing?.status ?? 'new',
    notes: existing?.notes ?? '',
    tags: (existing?.tags ?? []).join(', '),
  });
  const [rows, setRows] = useState([]);
  const [seeded, setSeeded] = useState(!existing);
  const [error, setError] = useState('');

  const savedChildren = useLiveQuery(
    () => (existing ? db.entries.where('parent_id').equals(existing.id).toArray() : Promise.resolve([])),
    [existing?.id]
  );

  // Seed child rows once from the database; later live updates must not overwrite unsaved edits.
  useEffect(() => {
    if (seeded || !savedChildren) return;
    setRows(savedChildren.map(c => ({ key: c.id, record: c, subtype: c.subtype || 'phrase', hangul: c.hangul, meaning: c.meaning })));
    setSeeded(true);
  }, [savedChildren, seeded]);

  const set = (field) => (e) => setForm(f => ({ ...f, [field]: e.target.value }));

  const duplicate = useMemo(() => {
    const h = form.hangul.trim();
    return h && entries.some(e => e.hangul === h && e.id !== existing?.id);
  }, [form.hangul, entries, existing?.id]);

  const updateRow = (key, patch) => setRows(rs => rs.map(r => (r.key === key ? { ...r, ...patch } : r)));
  const removeRow = (key) => setRows(rs => rs.filter(r => r.key !== key));

  const handleSave = () => {
    const hangul = form.hangul.trim();
    const meaning = form.meaning.trim();
    if (!hangul) return setError('Hangul is required.');
    if (!meaning) return setError('Meaning is required.');
    const orphan = rows.find(r => !r.hangul.trim() && r.meaning.trim());
    if (orphan) return setError('Each phrase or sentence needs its Hangul text.');
    setError('');

    const srs = existing && existing.status === form.status ? {} : srsDefaultsForStatus(form.status);
    const word = {
      ...(existing ?? createEntry({ type: 'word' })),
      hangul,
      meaning,
      part_of_speech: form.part_of_speech,
      formality: form.formality,
      notes: form.notes.trim(),
      tags: form.tags.split(',').map(t => t.trim()).filter(Boolean),
      ...srs,
    };

    const children = rows
      .filter(r => r.hangul.trim())
      .map(r => ({
        ...(r.record ?? createEntry({ type: 'child', parent_id: word.id })),
        type: 'child',
        subtype: r.subtype,
        parent_id: word.id,
        hangul: r.hangul.trim(),
        meaning: r.meaning.trim(),
      }));

    onSave(word, children);
  };

  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
        <div style={{ gridColumn: '1 / -1' }}>
          <Field label="Hangul">
            <input className="ks-input ks-kr-input" value={form.hangul} onChange={set('hangul')} autoFocus placeholder="e.g. 먹다" />
          </Field>
          {duplicate && (
            <div style={{ fontSize: 12, color: 'var(--text-3)', marginTop: 6 }}>This word is already in your vocabulary.</div>
          )}
        </div>
        <div style={{ gridColumn: '1 / -1' }}>
          <Field label="Meaning">
            <input className="ks-input" value={form.meaning} onChange={set('meaning')} placeholder="to eat" />
          </Field>
        </div>
        <Field label="Part of speech">
          <select className="ks-select" value={form.part_of_speech} onChange={set('part_of_speech')}>
            <option value="">—</option>
            {POS_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
        </Field>
        <Field label="Formality">
          <select className="ks-select" value={form.formality} onChange={set('formality')}>
            {FORMALITY_OPTIONS.map(o => <option key={o.v} value={o.v}>{o.label}</option>)}
          </select>
        </Field>
        <Field label="Status">
          <select className="ks-select" value={form.status} onChange={set('status')}>
            {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </Field>
        <Field label="Tags">
          <input className="ks-input" value={form.tags} onChange={set('tags')} placeholder="comma-separated" />
        </Field>
        <div style={{ gridColumn: '1 / -1' }}>
          <Field label="Notes">
            <textarea className="ks-textarea" value={form.notes} onChange={set('notes')} placeholder="Usage, mnemonics, context" />
          </Field>
        </div>
      </div>

      <div style={{ borderTop: '1px solid var(--border)', paddingTop: 14, marginBottom: 14 }}>
        <div className="ks-label">Phrases, sentences &amp; conjugations</div>
        {rows.length === 0 && (
          <div style={{ fontSize: 13, color: 'var(--text-3)', marginBottom: 10 }}>No attached examples yet.</div>
        )}
        {rows.map(r => (
          <div key={r.key} style={{ display: 'grid', gridTemplateColumns: '120px 1fr 1fr auto', gap: 8, marginBottom: 8, alignItems: 'center' }}>
            <select className="ks-select" value={r.subtype} onChange={e => updateRow(r.key, { subtype: e.target.value })}>
              {SUBTYPE_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
            <input className="ks-input ks-kr-input" value={r.hangul} placeholder="Hangul" onChange={e => updateRow(r.key, { hangul: e.target.value })} />
            <input className="ks-input" value={r.meaning} placeholder="Meaning" onChange={e => updateRow(r.key, { meaning: e.target.value })} />
            <button className="ks-btn-icon" onClick={() => removeRow(r.key)} aria-label="Remove">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </button>
          </div>
        ))}
        <button className="ks-btn-ghost" onClick={() => setRows(rs => [...rs, blankRow()])}>+ Add example</button>
      </div>

      {error && <div style={{ color: 'var(--red)', fontSize: 13, marginBottom: 12 }}>{error}</div>}

      <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
        {onCancel && <button className="ks-btn-ghost" onClick={onCancel}>Cancel</button>}
        <button className="ks-btn" onClick={handleSave}>{existing ? 'Save changes' : 'Add word'}</button>
      </div>
    </div>
  );
}
