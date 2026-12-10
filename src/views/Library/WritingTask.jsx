import React, { useState } from 'react';
import { useWriting, createWritingEntry } from '../../hooks/useWriting';
import { useAISettings } from '../../hooks/useAISettings';
import { useLanguage } from '../../contexts/LanguageContext';
import { correctWriting } from '../../lib/ai';
import KoreanKeyboard, { KeyboardToggle } from '../../components/KoreanKeyboard';

// The unit's writing task (쓰기), done inside the book: write, check with AI when a key is set, and
// save it to Writing, tagged with the book and unit. The draft is kept in this browser until saved.
export default function WritingTask({ book, unit, unitTag, flash }) {
  const draftKey = `nexo_book_writing_${book.id}_${unit.id}`;
  const load = () => { try { return JSON.parse(localStorage.getItem(draftKey)) || {}; } catch { return {}; } };
  const [form, setFormState] = useState(() => ({ text: '', corrections: [], corrected: '', checkedText: null, entryId: null, dateAdded: null, ...load() }));
  const setForm = (fn) => setFormState(f => {
    const next = typeof fn === 'function' ? fn(f) : fn;
    try { localStorage.setItem(draftKey, JSON.stringify(next)); } catch { /* storage unavailable */ }
    return next;
  });
  const [keyboard, setKeyboard] = useState(false);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const { saveEntry } = useWriting();
  const { apiKey, provider } = useAISettings();
  const { language } = useLanguage();
  const [taskKo, taskEn] = splitTask(unit.reading.writing);
  const checked = form.checkedText !== null && form.checkedText === form.text.trim();

  const check = async () => {
    setBusy('check'); setError('');
    try {
      const r = await correctWriting(provider, apiKey, language, form.text.trim());
      setForm(f => ({ ...f, corrections: r.corrections ?? [], corrected: r.corrected ?? '', checkedText: f.text.trim() }));
    } catch (e) {
      setError(e.message || 'The AI check failed. Try again.');
    } finally { setBusy(''); }
  };

  const save = async () => {
    setBusy('save'); setError('');
    const payload = {
      topic: `${book.title} · Unit ${unit.number}: ${taskEn || taskKo}`,
      korean: form.text.trim(),
      notes: `Writing task, SB p.${unit.reading.page}: ${unit.reading.writing}`,
      tags: [book.id, unitTag, 'textbook'],
      corrections: checked ? form.corrections : [],
    };
    // Saving again updates the same Writing entry instead of adding a second one.
    const entry = form.entryId ? { id: form.entryId, date_added: form.dateAdded, ...payload } : createWritingEntry(payload);
    try {
      await saveEntry(entry);
      setForm(f => ({ ...f, entryId: entry.id, dateAdded: entry.date_added }));
      flash(form.entryId ? 'Updated in Writing' : 'Saved to Writing', 'success');
    } catch (e) {
      setError(e.message || 'Could not save.');
    } finally { setBusy(''); }
  };

  return (
    <section className="ks-card ks-lib-section ks-lib-writing">
      <div className="ks-lib-unit-n">Writing · SB p.{unit.reading.page}</div>
      <h3 className="ks-kr">{taskKo}</h3>
      {taskEn && <div className="ks-lib-muted">{taskEn}</div>}
      <div className="ks-lib-writing-box">
        <textarea className="ks-textarea ks-kr" rows={6} value={form.text} aria-label="Your text"
          placeholder="Write here…" onChange={e => setForm(f => ({ ...f, text: e.target.value }))} />
        <KeyboardToggle open={keyboard} onToggle={() => setKeyboard(k => !k)} />
      </div>
      {keyboard && <KoreanKeyboard value={form.text} onChange={v => setForm(f => ({ ...f, text: v }))} />}

      {checked && (
        form.corrections.length ? (
          <ul className="ks-lib-fixes">
            {form.corrections.map((c, i) => (
              <li key={i}><s className="ks-kr">{c.wrong}</s> → <b className="ks-kr">{c.right}</b>{c.explanation && <span className="ks-lib-muted"> · {c.explanation}</span>}</li>
            ))}
          </ul>
        ) : <div className="ks-lib-ok">No mistakes found.</div>
      )}
      {error && <div className="ks-lib-error" role="alert">{error}</div>}

      <div className="ks-lib-row ks-lib-writing-actions">
        {apiKey
          ? <button className="ks-btn-ghost" disabled={!form.text.trim() || busy || checked} onClick={check}>{busy === 'check' ? 'Checking…' : 'Check with AI'}</button>
          : <span className="ks-lib-muted ks-lib-small">Add an AI key in Settings to have your text checked.</span>}
        {checked && form.corrections.length > 0 && (
          <button className="ks-btn-ghost" onClick={() => setForm(f => {
            const fixed = f.corrected || f.corrections.reduce((t, c) => (c.wrong ? t.split(c.wrong).join(c.right) : t), f.text);
            return { ...f, text: fixed, checkedText: null };
          })}>Apply fixes</button>
        )}
        <button className="ks-btn" disabled={!form.text.trim() || busy} onClick={save}>{form.entryId ? 'Update in Writing' : 'Save to Writing'}</button>
      </div>
    </section>
  );
}

// The book gives the task in Korean, then English ("자기소개를 쓰세요. Write a self-introduction …").
function splitTask(task) {
  const m = task.match(/^(.*?[가-힣][^A-Za-z]*?)\s+([A-Z].*)$/);
  return m ? [m[1].trim(), m[2].trim()] : [task, ''];
}
