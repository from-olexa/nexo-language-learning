import React, { useState } from 'react';
import { useDialogFocus } from '../../hooks/useDialogFocus';
import { linkKind } from '../../hooks/useBooks';

export const KIND_LABEL = { youtube: 'YouTube video', channel: 'YouTube channel', pdf: 'PDF', link: 'Website' };

// Adds or edits a link in the Library: the address decides the kind (YouTube video or channel, PDF, website).
export default function LinkDialog({ item, onSave, onDelete, onImportBook, onClose }) {
  const ref = useDialogFocus();
  const [form, setForm] = useState({ url: item?.url || '', title: item?.title || '', notes: item?.notes || '' });
  const [error, setError] = useState('');
  const [confirm, setConfirm] = useState(false);
  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    let url = form.url.trim();
    if (url && !/^https?:\/\//i.test(url)) url = `https://${url}`;
    try { new URL(url); } catch { return setError('Enter a web address, like https://www.youtube.com/@talktomeinkorean'); }
    const title = form.title.trim() || new URL(url).hostname.replace(/^www\./, '');
    await onSave({ ...item, url, title, notes: form.notes.trim() });
    onClose();
  };

  const kind = form.url.trim() ? linkKind(/^https?:\/\//i.test(form.url.trim()) ? form.url.trim() : `https://${form.url.trim()}`) : null;

  return (
    <div className="ks-modal-bg ks-wf-backdrop" onClick={e => { if (e.target === e.currentTarget) onClose(); }} onKeyDown={e => { if (e.key === 'Escape' && !e.nativeEvent.isComposing) onClose(); }}>
      <form ref={ref} tabIndex={-1} className="ks-wf-modal ks-lb-dialog" role="dialog" aria-modal="true" aria-labelledby="ks-lb-dialog-title" onSubmit={submit}>
        <div className="ks-as-head">
          <h2 id="ks-lb-dialog-title">{item ? 'Edit link' : 'Add to library'}</h2>
          <button type="button" className="ks-btn-icon" onClick={onClose} aria-label="Close">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12" /></svg>
          </button>
        </div>
        <label className="ks-td-lbl" htmlFor="ks-lb-url">Link</label>
        <input id="ks-lb-url" className="ks-input" autoFocus value={form.url} onChange={e => { set('url')(e); setError(''); }}
          placeholder="A website, a YouTube video or channel, a PDF" inputMode="url" />
        {kind && <div className="ks-lb-kind">Saved as: <b>{KIND_LABEL[kind]}</b></div>}
        <label className="ks-td-lbl" htmlFor="ks-lb-title">Title</label>
        <input id="ks-lb-title" className="ks-input" value={form.title} onChange={set('title')} placeholder="Talk To Me In Korean" />
        <label className="ks-td-lbl" htmlFor="ks-lb-notes">Notes</label>
        <textarea id="ks-lb-notes" className="ks-textarea" rows={3} value={form.notes} onChange={set('notes')} placeholder="What it is for, where you stopped…" />
        {error && <div className="ks-lib-error" role="alert">{error}</div>}
        <div className="ks-lb-dialog-foot">
          {item && onDelete && (confirm
            ? <><span className="ks-lib-muted ks-lib-small">Remove this link?</span><button type="button" className="ks-btn-danger" onClick={() => { onDelete(item.id); onClose(); }}>Remove</button></>
            : <button type="button" className="ks-btn-ghost" onClick={() => setConfirm(true)}>Remove</button>)}
          {!item && onImportBook && <button type="button" className="ks-btn-ghost" onClick={() => { onClose(); onImportBook(); }}>Import a book file instead</button>}
          <span className="ks-lb-grow" />
          <button type="button" className="ks-btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="ks-btn" disabled={!form.url.trim()}>{item ? 'Save' : 'Add'}</button>
        </div>
      </form>
    </div>
  );
}
