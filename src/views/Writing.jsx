import React, { useState } from 'react';
import PageHeader from '../components/PageHeader';
import Field from '../components/ui/Field';
import { useWriting, createWritingEntry } from '../hooks/useWriting';
import { useAISettings } from '../hooks/useAISettings';
import { useLanguage } from '../contexts/LanguageContext';
import { correctWriting } from '../lib/ai';
import { dateFormat } from '../lib/utils';

const blankForm = () => ({ id: null, date_added: null, topic: '', korean: '', notes: '', tags: '', corrections: [], corrected: '' });

// Free-writing journal. Corrections from the AI are saved with the entry;
// the corrected full text is shown only while the entry is being edited.
export default function Writing() {
  const { entries, saveEntry, deleteEntry } = useWriting();
  const { apiKey, provider } = useAISettings();
  const { language } = useLanguage();

  const [form, setForm] = useState(null); // null = list view, object = editor
  const [checking, setChecking] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [confirmId, setConfirmId] = useState(null);

  const set = (field) => (e) => setForm(f => ({ ...f, [field]: e.target.value }));

  const openNew = () => { setError(''); setForm(blankForm()); };
  const openEdit = (entry) => {
    setError('');
    setForm({
      id: entry.id,
      date_added: entry.date_added,
      topic: entry.topic || '',
      korean: entry.korean || '',
      notes: entry.notes || '',
      tags: (entry.tags || []).join(', '),
      corrections: entry.corrections || [],
      corrected: '',
    });
  };

  const handleCheck = async () => {
    if (!form.korean.trim()) return;
    setChecking(true);
    setError('');
    try {
      const result = await correctWriting(provider, apiKey, language, form.korean.trim());
      setForm(f => ({ ...f, corrections: result.corrections ?? [], corrected: result.corrected ?? '' }));
    } catch (e) {
      setError(e.message || 'AI check failed');
    } finally {
      setChecking(false);
    }
  };

  const handleSave = async () => {
    if (!form.korean.trim() && !form.topic.trim()) return setError('Write something before saving.');
    setError('');
    setSaving(true);
    const payload = {
      topic: form.topic.trim(),
      korean: form.korean.trim(),
      notes: form.notes.trim(),
      tags: form.tags.split(',').map(t => t.trim()).filter(Boolean),
      corrections: form.corrections,
    };
    const entry = form.id ? { id: form.id, date_added: form.date_added, ...payload } : createWritingEntry(payload);
    try {
      await saveEntry(entry);
      setForm(null);
    } catch (e) {
      setError(e.message || 'Could not save the entry');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    await deleteEntry(id);
    setConfirmId(null);
  };

  if (form) {
    return (
      <>
        <PageHeader title="Writing log" subtitle={form.id ? 'Edit entry' : 'New entry'} />
        <div className="ks-card" style={{ padding: 20 }}>
          <div style={{ display: 'grid', gap: 14 }}>
            <Field label="Topic">
              <input className="ks-input" value={form.topic} onChange={set('topic')} placeholder="What did you write about?" />
            </Field>
            <Field label="Text">
              <textarea className="ks-textarea ks-kr" style={{ minHeight: 140, fontSize: 16 }} value={form.korean} onChange={set('korean')} placeholder="Write in the language you are learning" />
            </Field>
            <Field label="Notes">
              <textarea className="ks-textarea" value={form.notes} onChange={set('notes')} placeholder="Ideas, things to remember" />
            </Field>
            <Field label="Tags">
              <input className="ks-input" value={form.tags} onChange={set('tags')} placeholder="comma-separated" />
            </Field>

            {form.corrections.length > 0 && (
              <div>
                <div className="ks-label">Corrections</div>
                {form.corrections.map((c, i) => (
                  <div key={i} className="ks-card-flat" style={{ padding: 12, marginBottom: 8 }}>
                    <div className="ks-kr" style={{ fontSize: 15 }}>
                      <span style={{ textDecoration: 'line-through', color: 'var(--text-3)' }}>{c.wrong}</span> → <strong>{c.right}</strong>
                    </div>
                    {c.explanation && <div style={{ fontSize: 13, color: 'var(--text-2)', marginTop: 4 }}>{c.explanation}</div>}
                  </div>
                ))}
              </div>
            )}
            {form.corrected && (
              <div>
                <div className="ks-label">Corrected text</div>
                <div className="ks-kr" style={{ fontSize: 16, lineHeight: 1.6 }}>{form.corrected}</div>
              </div>
            )}

            {error && <div style={{ color: 'var(--red)', fontSize: 13 }}>{error}</div>}
            {!apiKey && (
              <div style={{ fontSize: 12, color: 'var(--text-3)' }}>Add an AI API key in Settings to check your text with AI.</div>
            )}

            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
              <button className="ks-btn-ghost" onClick={() => setForm(null)}>Cancel</button>
              {apiKey && (
                <button className="ks-btn-ghost" onClick={handleCheck} disabled={checking || !form.korean.trim()}>
                  {checking ? 'Checking…' : 'Check with AI'}
                </button>
              )}
              <button className="ks-btn" onClick={handleSave} disabled={saving}>{saving ? 'Saving…' : 'Save entry'}</button>
            </div>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Writing log"
        subtitle={`${entries.length} ${entries.length === 1 ? 'entry' : 'entries'}`}
        right={<button className="ks-btn" onClick={openNew}>New entry</button>}
      />

      {entries.length === 0 && (
        <div className="ks-empty">No entries yet. Write your first paragraph.</div>
      )}

      <div style={{ display: 'grid', gap: 12 }}>
        {entries.map(entry => (
          <div key={entry.id} className="ks-card" style={{ padding: 18 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'baseline', marginBottom: 8 }}>
              <div style={{ fontWeight: 700, fontSize: 15 }}>{entry.topic || 'Untitled'}</div>
              <div style={{ fontSize: 12, color: 'var(--text-3)', whiteSpace: 'nowrap' }}>{dateFormat(entry.date_added)}</div>
            </div>
            {entry.korean && (
              <div className="ks-kr" style={{ fontSize: 15, lineHeight: 1.6, whiteSpace: 'pre-wrap', marginBottom: 8 }}>{entry.korean}</div>
            )}
            {entry.corrections?.length > 0 && (
              <div style={{ fontSize: 12, color: 'var(--text-2)', marginBottom: 8 }}>
                {entry.corrections.length} {entry.corrections.length === 1 ? 'correction' : 'corrections'}
              </div>
            )}
            {entry.tags?.length > 0 && (
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>
                {entry.tags.map(t => <span key={t} className="ks-tag">{t}</span>)}
              </div>
            )}
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              {confirmId === entry.id ? (
                <>
                  <button className="ks-btn-danger" onClick={() => handleDelete(entry.id)}>Yes, delete</button>
                  <button className="ks-btn-ghost" onClick={() => setConfirmId(null)}>Cancel</button>
                </>
              ) : (
                <>
                  <button className="ks-btn-ghost" onClick={() => openEdit(entry)}>Edit</button>
                  <button className="ks-btn-ghost" onClick={() => setConfirmId(entry.id)}>Delete</button>
                </>
              )}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
