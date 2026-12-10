import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useWriting, createWritingEntry } from '../hooks/useWriting';
import { useEntries } from '../hooks/useEntries';
import { useGrammar } from '../hooks/useGrammar';
import { useAISettings } from '../hooks/useAISettings';
import Illustration from '../components/Illustration';
import KoreanKeyboard, { KeyboardToggle } from '../components/KoreanKeyboard';
import { useLanguage } from '../contexts/LanguageContext';
import { correctWriting } from '../lib/ai';
import { dateFormat, todayKey } from '../lib/utils';
import '../styles/ds-writing.css';

// Writing (layout B): a daily prompt built from your own words, a large editor whose AI corrections
// are shown inline, feedback and "words you used" on the right, and past entries one click away.

const PROMPTS = [
  'Write three sentences about your weekend.',
  'Describe your morning today in three or four sentences.',
  'Write about a friend or family member: who they are and what they like.',
  'Write about your favourite food and where you eat it.',
  'Describe your room or your home.',
  'Write about what you will do this evening.',
  'Write a short message to a friend inviting them somewhere.',
  'Write about the weather today and what you like to do in it.',
  'Describe a place you want to visit and why.',
  'Write about something you bought recently.',
];

// One stable pick per day: a small hash of the date.
const DRAFT_KEY = 'nexo_writing_draft';
const daySeed = () => [...todayKey()].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 100003, 11);
const pickDaily = (list, count, salt = 0) => {
  if (!list.length) return [];
  const out = [], seed = daySeed() + salt;
  for (let i = 0; out.length < Math.min(count, list.length) && i < list.length * 3; i++) {
    const item = list[(seed * (i + 7) + i * 13) % list.length];
    if (!out.includes(item)) out.push(item);
  }
  return out;
};

// Does the text use this word? Verbs and adjectives are matched on their stem (먹다 → 먹), so 먹었어요 counts.
const usesWord = (text, hangul) => {
  const h = hangul.trim();
  if (!h || !text) return false;
  const stem = h.length > 1 && h.endsWith('다') ? h.slice(0, -1) : h;
  if (stem.length > 1) return text.includes(stem);
  // One-syllable stems (가, 하, 저…) only count at the start of a word, so 친구하고 doesn't count as 하다.
  return new RegExp(`(^|[\\s.,!?"'(])${stem}`).test(text);
};

const countSentences = (text) => text.split(/[.?!。？！\n]+/).filter(s => s.trim()).length;

// Splits the text into plain parts and corrections, so each mistake can be shown struck through with its fix.
function markCorrections(text, corrections) {
  const parts = [];
  let rest = text, guard = 0;
  while (rest && guard++ < 200) {
    let best = null;
    corrections.forEach((c, i) => {
      if (!c.wrong) return;
      const at = rest.indexOf(c.wrong);
      if (at >= 0 && (!best || at < best.at)) best = { at, c, i };
    });
    if (!best) { parts.push(rest); break; }
    if (best.at) parts.push(rest.slice(0, best.at));
    parts.push({ fix: best.c, i: best.i });
    rest = rest.slice(best.at + best.c.wrong.length);
  }
  return parts;
}

const blankForm = (topic = '') => ({ id: null, date_added: null, topic, korean: '', notes: '', tags: '', corrections: [], corrected: '', checkedText: null });

export default function Writing({ onOpenSettings }) {
  const { entries, saveEntry, deleteEntry } = useWriting();
  const { entries: vocab } = useEntries();
  const { patterns } = useGrammar();
  const { apiKey, provider } = useAISettings();
  const { language } = useLanguage();

  const words = useMemo(() => (vocab || []).filter(e => e.type === 'word'), [vocab]);
  const prompt = useMemo(() => {
    const practising = words.filter(w => w.status === 'learning' || w.status === 'reviewing');
    return {
      text: PROMPTS[daySeed() % PROMPTS.length],
      words: pickDaily(practising.length >= 4 ? practising : words, 4),
      pattern: pickDaily(patterns, 1, 5)[0] || null,
    };
  }, [words, patterns]);

  // Unsaved text is kept as a draft in this browser, so leaving the page (or reloading) never loses it.
  const [draft] = useState(() => { try { return JSON.parse(localStorage.getItem(DRAFT_KEY)); } catch { return null; } });
  // The page opens on the journal (all entries); today's prompt and the editor open from a button.
  // An unsaved draft reopens the editor so it is never hidden.
  const [view, setView] = useState(() => (draft ? 'write' : 'past')); // 'past' (journal) | 'write'
  const [form, setForm] = useState(() => draft?.form || blankForm(prompt.text));
  const [checking, setChecking] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [isDirty, setIsDirty] = useState(() => !!draft);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [confirmId, setConfirmId] = useState(null);
  const textRef = useRef(null);
  const [kbOpen, setKbOpen] = useState(() => { try { return localStorage.getItem('nexo_writing_kb') === '1'; } catch { return false; } }); // on-screen Korean keyboard, remembered

  useEffect(() => {
    try {
      if (isDirty) localStorage.setItem(DRAFT_KEY, JSON.stringify({ form }));
      else localStorage.removeItem(DRAFT_KEY);
    } catch { /* storage unavailable */ }
  }, [form, isDirty]);

  const set = (field) => (e) => { setIsDirty(true); setForm(f => ({ ...f, [field]: e.target.value })); };
  const reviewing = form.checkedText !== null && form.checkedText === form.korean; // show corrections inline

  const used = useMemo(() => words.filter(w => usesWord(form.korean, w.hangul)), [words, form.korean]);
  const promptUsed = prompt.words.filter(w => usesWord(form.korean, w.hangul)).length;
  const sentences = countSentences(form.korean);

  const confirmLeave = () => !isDirty || window.confirm('You have unsaved changes. Leave anyway?');
  const startNew = () => {
    if (!confirmLeave()) return;
    setForm(blankForm(prompt.text)); setIsDirty(false); setError(''); setView('write'); setDetailsOpen(false);
  };
  const openEntry = (entry) => {
    if (!confirmLeave()) return;
    setForm({
      id: entry.id, date_added: entry.date_added, topic: entry.topic || '', korean: entry.korean || '',
      notes: entry.notes || '', tags: (entry.tags || []).join(', '), corrections: entry.corrections || [],
      corrected: '', checkedText: entry.corrections?.length ? entry.korean || '' : null,
    });
    setIsDirty(false); setError(''); setView('write'); setDetailsOpen(!!(entry.notes || entry.tags?.length));
  };

  // Adds a word from the prompt at the cursor.
  const insertWord = (hangul) => {
    const el = textRef.current;
    const at = el ? el.selectionStart : form.korean.length;
    const before = form.korean.slice(0, at), after = form.korean.slice(at);
    const pad = before && !/\s$/.test(before) ? ' ' : '';
    setIsDirty(true);
    setForm(f => ({ ...f, korean: before + pad + hangul + after }));
    requestAnimationFrame(() => { if (el) { el.focus(); const p = at + pad.length + hangul.length; el.setSelectionRange(p, p); } });
  };

  const handleCheck = async () => {
    if (!form.korean.trim()) return;
    setChecking(true); setError('');
    try {
      const result = await correctWriting(provider, apiKey, language, form.korean.trim());
      setIsDirty(true);
      setForm(f => ({ ...f, korean: f.korean.trim(), corrections: result.corrections ?? [], corrected: result.corrected ?? '', checkedText: f.korean.trim() }));
    } catch (e) {
      setError(e.message || 'The AI check failed. Try again.');
    } finally {
      setChecking(false);
    }
  };

  const applyFixes = () => {
    const fixed = form.corrected || form.corrections.reduce((t, c) => (c.wrong ? t.split(c.wrong).join(c.right) : t), form.korean);
    setIsDirty(true);
    setForm(f => ({ ...f, korean: fixed, checkedText: null }));
  };

  const handleSave = async () => {
    if (!form.korean.trim() && !form.topic.trim()) return setError('Write something before saving.');
    setError(''); setSaving(true);
    const payload = {
      topic: form.topic.trim(), korean: form.korean.trim(), notes: form.notes.trim(),
      tags: form.tags.split(',').map(t => t.trim()).filter(Boolean), corrections: form.corrections,
    };
    const entry = form.id ? { id: form.id, date_added: form.date_added, ...payload } : createWritingEntry(payload);
    try {
      await saveEntry(entry);
      setIsDirty(false);
      setForm(f => ({ ...f, id: entry.id, date_added: entry.date_added }));
    } catch (e) {
      setError(e.message || 'Could not save the entry.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    await deleteEntry(id);
    setConfirmId(null);
    if (form.id === id) { setForm(blankForm(prompt.text)); setIsDirty(false); }
  };

  const head = (
    <header className="ks-wr-head">
      <h1 className="ks-wr-title">
        Writing
        <span>{view === 'past' ? (entries.length ? `${entries.length} ${entries.length === 1 ? 'entry' : 'entries'} in your journal.` : 'Your journal, one prompt a day.') : 'One prompt a day, built from your words.'}</span>
      </h1>
      <div className="ks-wr-head-actions">
        {view === 'past'
          ? <>
              {isDirty && <button className="ks-btn-ghost" onClick={() => setView('write')}>Continue draft</button>}
              <button className="ks-btn" onClick={startNew}>Today’s prompt</button>
            </>
          : <>
              {form.id && <button className="ks-btn-ghost" onClick={startNew}>New entry</button>}
              <button className="ks-btn-ghost" onClick={() => setView('past')}>All entries · {entries.length}</button>
            </>}
      </div>
    </header>
  );

  if (view === 'past') {
    return (
      <div className="ks-wr">
        {head}
        {entries.length === 0 && (
          <div className="ks-card ks-wr-empty">
            <Illustration name="laptop" size={170} />
            <h3>No entries yet</h3>
            <p>Write a few sentences every day. Today’s prompt suggests words you are learning.</p>
            <button className="ks-btn" onClick={startNew}>Start today’s prompt</button>
          </div>
        )}
        <div className="ks-wr-past">
          {entries.map(entry => (
            <article key={entry.id} className="ks-card ks-wr-entry">
              <div className="ks-wr-entry-head">
                <h3>{entry.topic || 'Untitled'}</h3>
                <span className="ks-td-lbl">{dateFormat(entry.date_added)}</span>
              </div>
              {entry.korean && <p className="ks-kr ks-wr-entry-text">{entry.korean}</p>}
              <div className="ks-wr-entry-foot">
                <div className="ks-wr-entry-tags">
                  {entry.corrections?.length > 0 && <span className="ks-td-tag warn">{entry.corrections.length} {entry.corrections.length === 1 ? 'fix' : 'fixes'}</span>}
                  {(entry.tags || []).map(t => <span key={t} className="ks-td-tag">{t}</span>)}
                </div>
                <div className="ks-wr-entry-actions">
                  {confirmId === entry.id ? (
                    <>
                      <span className="ks-td-lbl">Delete this entry?</span>
                      <button className="ks-btn-ghost" onClick={() => setConfirmId(null)}>Cancel</button>
                      <button className="ks-btn ks-wr-danger" onClick={() => handleDelete(entry.id)}>Delete</button>
                    </>
                  ) : (
                    <>
                      <button className="ks-btn-ghost" onClick={() => setConfirmId(entry.id)}>Delete</button>
                      <button className="ks-btn-ghost" onClick={() => openEntry(entry)}>Open</button>
                    </>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    );
  }

  const fixCount = reviewing ? form.corrections.length : 0;

  return (
    <div className="ks-wr">
      {head}
      <div className="ks-wr-grid">
        <div className="ks-wr-col">
          <section className="ks-wr-prompt ks-wd-mesh m1 ks-dots">
            <div className="ks-td-glass ks-wr-prompt-glass">
              <div className="ks-td-lbl">{form.id ? `Entry · ${dateFormat(form.date_added)}` : 'Today’s prompt'}</div>
              <textarea
                className="ks-wr-topic" value={form.topic} onChange={set('topic')} aria-label="Topic" rows={1}
                placeholder="What are you writing about?"
              />
              {(prompt.words.length > 0 || prompt.pattern) && (
                <div className="ks-wr-chips">
                  {prompt.words.map(w => (
                    <button key={w.id} type="button" className={`ks-wr-chip ks-kr${usesWord(form.korean, w.hangul) ? ' used' : ''}`}
                      onClick={() => insertWord(w.hangul)} title={`${w.meaning} · click to add`}>{w.hangul}</button>
                  ))}
                  {prompt.pattern && <span className="ks-wr-chip pattern ks-kr" title={prompt.pattern.meaning}>{prompt.pattern.pattern}</span>}
                </div>
              )}
            </div>
          </section>

          <section className="ks-card ks-wr-editor">
            {reviewing ? (
              <div className="ks-kr ks-wr-marked" aria-label="Your text with corrections">
                {markCorrections(form.korean, form.corrections).map((p, i) => typeof p === 'string'
                  ? <span key={i}>{p}</span>
                  : <span key={i} className="ks-wr-fix" title={p.fix.explanation || ''}><del>{p.fix.wrong}</del><ins>{p.fix.right}</ins></span>)}
              </div>
            ) : (
              <textarea
                ref={textRef} className="ks-kr ks-wr-text" value={form.korean} onChange={set('korean')}
                placeholder="Start writing in Korean…" aria-label="Your text" lang="ko"
              />
            )}
            {!reviewing && kbOpen && (
              <KoreanKeyboard className="ks-wr-kb" value={form.korean} onChange={v => setForm(f => ({ ...f, korean: v }))} inputRef={textRef} newline />
            )}

            {detailsOpen && (
              <div className="ks-wr-details">
                <label><span className="ks-td-lbl">Notes</span><input className="ks-wr-input" value={form.notes} onChange={set('notes')} placeholder="Ideas, things to remember" /></label>
                <label><span className="ks-td-lbl">Tags</span><input className="ks-wr-input" value={form.tags} onChange={set('tags')} placeholder="daily, travel" /></label>
              </div>
            )}

            {error && <div className="ks-wr-error" role="alert">{error}</div>}

            <div className="ks-wr-foot">
              <span className="ks-td-lbl">
                {sentences} {sentences === 1 ? 'sentence' : 'sentences'}
                {reviewing ? ` · ${fixCount} ${fixCount === 1 ? 'fix' : 'fixes'}` : ''}
                {prompt.words.length ? ` · used ${promptUsed} of ${prompt.words.length} words` : ''}
                {isDirty ? ' · not saved' : form.id ? ' · saved' : ''}
              </span>
              <div className="ks-wr-foot-actions">
                {!reviewing && <KeyboardToggle open={kbOpen} onToggle={() => setKbOpen(o => { try { localStorage.setItem('nexo_writing_kb', o ? '' : '1'); } catch { /* storage unavailable */ } return !o; })} />}
                <button className="ks-wr-link" onClick={() => setDetailsOpen(o => !o)} aria-expanded={detailsOpen}>{detailsOpen ? 'Hide notes' : 'Notes and tags'}</button>
                {reviewing && <button className="ks-btn-ghost" onClick={() => setForm(f => ({ ...f, checkedText: null }))}>Edit text</button>}
                {reviewing && fixCount > 0 && <button className="ks-btn-ghost" onClick={applyFixes}>Apply fixes</button>}
                {!reviewing && apiKey && (
                  <button className="ks-btn-ghost" onClick={handleCheck} disabled={checking || !form.korean.trim()}>{checking ? 'Checking…' : 'Check'}</button>
                )}
                <button className="ks-btn" onClick={handleSave} disabled={saving || (!isDirty && !!form.id)}>{saving ? 'Saving…' : form.id ? 'Save' : 'Save entry'}</button>
              </div>
            </div>
          </section>
        </div>

        <aside className="ks-wr-side">
          <section className="ks-card ks-wr-panel">
            <div className="ks-td-hd"><h3>Feedback</h3>{reviewing && <span className="ks-td-lbl">{fixCount} {fixCount === 1 ? 'fix' : 'fixes'}</span>}</div>
            {!apiKey && !reviewing && (
              <div className="ks-wr-note neutral">
                <span>Add an AI key to check your text. Feedback appears here.</span>
                {onOpenSettings && <button className="ks-wr-link" onClick={onOpenSettings}>Set up AI in Settings</button>}
              </div>
            )}
            {apiKey && !reviewing && <div className="ks-wr-note neutral">{form.korean.trim() ? 'Press Check when you are ready. Mistakes are marked in your text.' : 'Write a few sentences, then press Check.'}</div>}
            {reviewing && fixCount === 0 && <div className="ks-wr-note good"><b>No mistakes found</b><span>Nice work. Save the entry to keep it.</span></div>}
            {reviewing && form.corrections.map((c, i) => (
              <div key={i} className="ks-wr-note fix">
                <b className="ks-kr">{c.wrong} → {c.right}</b>
                {c.explanation && <span>{c.explanation}</span>}
              </div>
            ))}
          </section>

          <section className="ks-card ks-wr-panel ks-wr-used">
            <div className="ks-td-hd"><h3>Words you used</h3>{used.length > 0 && <span className="ks-td-lbl">{used.length}</span>}</div>
            {used.length === 0 && <div className="ks-wr-none">Words from your list appear here as you use them.</div>}
            {used.slice(0, 8).map(w => (
              <div key={w.id} className="ks-wr-word"><span className="ks-kr">{w.hangul}</span><span>{w.meaning}</span></div>
            ))}
            {used.length > 8 && <div className="ks-wr-none">and {used.length - 8} more</div>}
          </section>
        </aside>
      </div>
    </div>
  );
}
