import React, { useState, useEffect, useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db/database';
import { createEntry, srsDefaultsForStatus } from '../../lib/srs';
import { uuid } from '../../lib/utils';
import { FORMALITY_OPTIONS, POS_OPTIONS } from '../../constants';
import { conjugate } from '../../lib/conjugate';
import { useLanguage } from '../../contexts/LanguageContext';
import { useAISettings } from '../../hooks/useAISettings';
import { generatePhrases, generateExamples } from '../../lib/ai';
import '../../styles/ds-words-form.css';

const STATUS_OPTIONS = ['new', 'learning', 'reviewing', 'mastered'];
const SUBTYPE_OPTIONS = ['phrase', 'sentence', 'conjugation'];
// The types most words use; the rest open with "More types".
const MAIN_TYPES = ['noun', 'verb', 'adjective', 'adverb', 'expression'];

const blankRow = () => ({ key: uuid(), record: null, subtype: 'phrase', hangul: '', meaning: '' });
const emptyForm = (prefillHangul = '') => ({ hangul: prefillHangul, meaning: '', part_of_speech: '', formality: '', status: 'new', notes: '', tags: '' });

const CloseIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
);
const PlusIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
);

// One row of choice chips; clicking the chosen chip again clears it when `clearable`.
function Chips({ options, value, onChange, clearable = true, label }) {
  return (
    <div className="ks-wf-chips" role="radiogroup" aria-label={label}>
      {options.map(o => {
        const v = typeof o === 'string' ? o : o.v;
        const text = typeof o === 'string' ? o : o.label.split(' / ')[0];
        return (
          <button key={v} type="button" role="radio" aria-checked={value === v} className={`ks-wf-chip${value === v ? ' on' : ''}`}
            onClick={() => onChange(value === v && clearable ? '' : v)}>{text}</button>
        );
      })}
    </div>
  );
}

// Add / edit a word together with its attached phrases, sentences and conjugations.
// Children keep their SRS state when the word is edited (matched by their stored record).
// `onSave(word, children, { another })`: `another` is true for "Save and add another" (add mode only);
// the form then clears itself and stays open.
const SparkIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z" /><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z" /></svg>
);

export default function WordForm({ existing, prefillHangul = '', entries = [], onSave, onCancel, headerExtra }) {
  // Callers pass { word, children }. Children are always read from the database, because
  // some callers (Songs) pass an empty list; trusting it would delete examples on save.
  const word0 = existing?.word ?? null;
  const [form, setForm] = useState(() => word0 ? {
    hangul: word0.hangul ?? '',
    meaning: word0.meaning ?? '',
    part_of_speech: word0.part_of_speech ?? '',
    formality: word0.formality ?? '',
    status: word0.status ?? 'new',
    notes: word0.notes ?? '',
    tags: (word0.tags ?? []).join(', '),
  } : emptyForm(prefillHangul));
  const [rows, setRows] = useState([]);
  const [seeded, setSeeded] = useState(!word0);
  const [error, setError] = useState('');
  const [moreOpen, setMoreOpen] = useState(() => !!(word0 && (word0.notes || word0.tags?.length || word0.status !== 'new')));
  const [allTypes, setAllTypes] = useState(false);
  const [formKey, setFormKey] = useState(0); // remounts the Korean input (autofocus) after "Save and add another"
  // Korean verbs and adjectives get their conjugated forms generated (src/lib/conjugate.js).
  // New words start with them on; an existing word gets them only when asked, so editing never adds cards by surprise.
  const { language } = useLanguage();
  const [conjOn, setConjOn] = useState(!word0);
  const [conjEdits, setConjEdits] = useState({}); // key → { form?, off? }

  const savedChildren = useLiveQuery(
    () => (word0 ? db.entries.where('parent_id').equals(word0.id).toArray() : Promise.resolve([])),
    [word0?.id]
  );

  // Seed child rows once from the database; later live updates must not overwrite unsaved edits.
  useEffect(() => {
    if (seeded || !savedChildren) return;
    setRows(savedChildren.map(c => ({ key: c.id, record: c, subtype: c.subtype || 'phrase', hangul: c.hangul, meaning: c.meaning })));
    setSeeded(true);
  }, [savedChildren, seeded]);

  const set = (field) => (e) => setForm(f => ({ ...f, [field]: e.target.value }));
  const setValue = (field) => (v) => setForm(f => ({ ...f, [field]: v }));

  const duplicate = useMemo(() => {
    const h = form.hangul.trim();
    return h && entries.some(e => e.hangul === h && e.id !== word0?.id);
  }, [form.hangul, entries, word0?.id]);

  const conjType = form.part_of_speech === 'adjective' ? 'adjective' : 'verb';
  const canConjugate = language === 'Korean' && (form.part_of_speech === 'verb' || form.part_of_speech === 'adjective') && /다$/.test(form.hangul.trim());
  const hasSavedConj = rows.some(r => r.subtype === 'conjugation');
  const generated = useMemo(() => (canConjugate ? conjugate(form.hangul.trim(), conjType) : []), [canConjugate, form.hangul, conjType]);
  const conjForms = generated.map(f => ({ ...f, form: conjEdits[f.key]?.form ?? f.form, off: !!conjEdits[f.key]?.off }));
  const showConj = canConjugate && generated.length > 0 && !hasSavedConj;
  const editConj = (key, patch) => setConjEdits(c => ({ ...c, [key]: { ...c[key], ...patch } }));

  // AI enrich: fills in three phrases or two sentences for the word (shown only with an AI key).
  const { apiKey, provider } = useAISettings();
  const [aiBusy, setAiBusy] = useState(''); // 'phrase' | 'sentence' while waiting
  const aiAdd = async (kind) => {
    const hangul = form.hangul.trim();
    if (!hangul) return setError('Add the Korean word first.');
    setAiBusy(kind); setError('');
    try {
      const items = kind === 'phrase'
        ? await generatePhrases(provider, apiKey, language, hangul, form.meaning.trim())
        : await generateExamples(provider, apiKey, language, hangul, form.meaning.trim());
      setRows(rs => {
        const have = new Set(rs.map(r => r.hangul.trim()));
        const fresh = (items || []).filter(i => i?.hangul && !have.has(i.hangul.trim()))
          .map(i => ({ ...blankRow(), subtype: kind, hangul: i.hangul.trim(), meaning: (i.meaning || '').trim() }));
        return [...rs.filter(r => r.hangul.trim() || r.meaning.trim()), ...fresh];
      });
    } catch (e) {
      setError(`AI could not write ${kind === 'phrase' ? 'phrases' : 'sentences'}: ${e.message || 'try again'}`);
    } finally { setAiBusy(''); }
  };

  const updateRow = (key, patch) => setRows(rs => rs.map(r => (r.key === key ? { ...r, ...patch } : r)));
  const removeRow = (key) => setRows(rs => rs.filter(r => r.key !== key));

  const handleSave = (another = false) => {
    const hangul = form.hangul.trim();
    const meaning = form.meaning.trim();
    if (!hangul) return setError('Add the Korean word.');
    if (!meaning) return setError('Add what the word means.');
    const orphan = rows.find(r => !r.hangul.trim() && r.meaning.trim());
    if (orphan) return setError('Each phrase or sentence needs its Korean text.');
    setError('');

    const srs = word0 && word0.status === form.status ? {} : srsDefaultsForStatus(form.status);
    const word = {
      ...(word0 ?? createEntry({ type: 'word' })),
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

    // Ticked conjugated forms become 'conjugation' cards: "polite past · to eat".
    const existingForms = new Set(children.map(c => c.hangul));
    const conjChildren = showConj && conjOn ? conjForms
      .filter(f => !f.off && f.form.trim() && !existingForms.has(f.form.trim()))
      .map(f => createEntry({ type: 'child', subtype: 'conjugation', parent_id: word.id, hangul: f.form.trim(), meaning: `${f.label} · ${meaning}` })) : [];

    onSave(word, [...children, ...conjChildren], { another });
    setConjEdits({});
    if (another) {
      // Keep the tags and type: words are usually added in batches from one source.
      setForm(f => ({ ...emptyForm(), tags: f.tags, part_of_speech: f.part_of_speech }));
      setRows([]);
      setFormKey(k => k + 1);
    }
  };

  const onKeyDown = (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') { e.preventDefault(); handleSave(); }
  };

  return (
    <div className="ks-wf" onKeyDown={onKeyDown}>
      <div className="ks-wf-head">
        <h2 className="ks-wf-title">{word0 ? 'Edit word' : 'Add a word'}</h2>
        <div className="ks-wf-head-actions">
          {headerExtra}
          {onCancel && <button type="button" className="ks-wf-close" onClick={onCancel} aria-label="Close"><CloseIcon /></button>}
        </div>
      </div>

      <div className="ks-wf-grid">
        <label className="ks-wf-field">
          <span className="ks-wf-label">Korean</span>
          <input key={formKey} className="ks-wf-input ks-kr ks-wf-korean" value={form.hangul} onChange={set('hangul')} autoFocus placeholder="먹다" />
          {duplicate && <span className="ks-wf-warn">This word is already in your words. Saving adds a second entry.</span>}
        </label>
        <label className="ks-wf-field">
          <span className="ks-wf-label">Meaning</span>
          <input className="ks-wf-input" value={form.meaning} onChange={set('meaning')} placeholder="to eat" />
        </label>
        <div className="ks-wf-field">
          <span className="ks-wf-label">Type</span>
          <Chips
            label="Type" value={form.part_of_speech} onChange={setValue('part_of_speech')}
            options={allTypes ? POS_OPTIONS : POS_OPTIONS.filter(p => MAIN_TYPES.includes(p) || p === form.part_of_speech)}
          />
          {!allTypes && <button type="button" className="ks-wf-more ks-wf-more-types" onClick={() => setAllTypes(true)}>+ More types</button>}
        </div>
        <div className="ks-wf-field">
          <span className="ks-wf-label">Formality</span>
          <Chips label="Formality" options={FORMALITY_OPTIONS.filter(o => o.v)} value={form.formality} onChange={setValue('formality')} />
        </div>
      </div>

      <div className="ks-wf-section">
        <div className="ks-wf-section-head">
          <span className="ks-wf-label">Phrases and sentences</span>
          <span className="ks-wf-hint">Join your reviews once the word reaches “reviewing”</span>
        </div>
        {rows.map(r => (
          <div key={r.key} className="ks-wf-row">
            <input className="ks-wf-input ks-kr ks-wf-row-ko" value={r.hangul} placeholder="Korean" aria-label="Phrase in Korean" onChange={e => updateRow(r.key, { hangul: e.target.value })} />
            <input className="ks-wf-input" value={r.meaning} placeholder="Meaning" aria-label="Phrase meaning" onChange={e => updateRow(r.key, { meaning: e.target.value })} />
            <select className="ks-wf-input ks-wf-select" value={r.subtype} aria-label="Kind" onChange={e => updateRow(r.key, { subtype: e.target.value })}>
              {SUBTYPE_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
            <button type="button" className="ks-wf-close small" onClick={() => removeRow(r.key)} aria-label="Remove this phrase"><CloseIcon /></button>
          </div>
        ))}
        <div className="ks-wf-addrow">
          <button type="button" className="ks-wf-add" onClick={() => setRows(rs => [...rs, blankRow()])}><PlusIcon /> Add a phrase</button>
          {apiKey && <>
            <button type="button" className="ks-wf-add ai" onClick={() => aiAdd('phrase')} disabled={!!aiBusy || !form.hangul.trim()}><SparkIcon /> {aiBusy === 'phrase' ? 'Writing…' : 'AI phrases'}</button>
            <button type="button" className="ks-wf-add ai" onClick={() => aiAdd('sentence')} disabled={!!aiBusy || !form.hangul.trim()}><SparkIcon /> {aiBusy === 'sentence' ? 'Writing…' : 'AI sentences'}</button>
          </>}
        </div>
      </div>

      {showConj && (
        <div className="ks-wf-section ks-wf-conj">
          <div className="ks-wf-section-head">
            <span className="ks-wf-label">Conjugated forms</span>
            {conjOn
              ? <span className="ks-wf-hint">{conjForms.filter(f => !f.off).length} of {conjForms.length} will be saved as cards · <button type="button" className="ks-wf-linkbtn" onClick={() => setConjOn(false)}>Don’t add</button></span>
              : <button type="button" className="ks-wf-more" onClick={() => setConjOn(true)}>+ Add conjugated forms</button>}
          </div>
          {conjOn && (
            <ul className="ks-wf-conj-list">
              {conjForms.map(f => (
                <li key={f.key} className={f.off ? 'off' : ''}>
                  <input type="checkbox" checked={!f.off} onChange={e => editConj(f.key, { off: !e.target.checked })} aria-label={`Save ${f.label}`} />
                  <input className="ks-wf-input ks-kr" value={f.form} onChange={e => editConj(f.key, { form: e.target.value })} aria-label={f.label} disabled={f.off} />
                  <span className="ks-wf-conj-label">{f.label}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="ks-wf-section">
        <button type="button" className="ks-wf-more" onClick={() => setMoreOpen(o => !o)} aria-expanded={moreOpen}>
          {moreOpen ? '−' : '+'} Status, tags and notes
        </button>
        {moreOpen && (
          <div className="ks-wf-grid ks-wf-more-body">
            <div className="ks-wf-field">
              <span className="ks-wf-label">Status</span>
              <Chips label="Status" options={STATUS_OPTIONS} value={form.status} onChange={setValue('status')} clearable={false} />
            </div>
            <label className="ks-wf-field">
              <span className="ks-wf-label">Tags</span>
              <input className="ks-wf-input" value={form.tags} onChange={set('tags')} placeholder="food, daily (comma-separated)" />
            </label>
            <label className="ks-wf-field ks-wf-wide">
              <span className="ks-wf-label">Notes</span>
              <textarea className="ks-wf-input ks-wf-notes" value={form.notes} onChange={set('notes')} placeholder="Usage, mnemonics, context" />
            </label>
          </div>
        )}
      </div>

      {error && <div className="ks-wf-error" role="alert">{error}</div>}

      <div className="ks-wf-foot">
        <span className="ks-wf-hint">Audio plays with your device’s voice.</span>
        <div className="ks-wf-foot-actions">
          {!word0 && <button type="button" className="ks-btn-ghost" onClick={() => handleSave(true)}>Save and add another</button>}
          <button type="button" className="ks-btn" onClick={() => handleSave(false)}>{word0 ? 'Save changes' : 'Save word'}</button>
        </div>
      </div>
    </div>
  );
}
