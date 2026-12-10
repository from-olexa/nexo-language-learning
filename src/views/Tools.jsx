import { eraseAllData } from '../lib/eraseAll';
import React, { useState, useRef, useEffect } from 'react';
import PageHeader from '../components/PageHeader';
import '../styles/ds-settings.css';
import { todayKey } from '../lib/utils';
import { THEMES, FONTS, ACCENTS, resolveTheme } from '../lib/themes';
import { toCSV, parseCSV, downloadFile } from '../lib/parsers';
import { useLanguage } from '../contexts/LanguageContext';
import { useMeta } from '../hooks/useMeta';
import { POPULAR_LANGUAGES } from '../constants';
import AISettings from './AISettings';

const th = { padding: '6px 10px', borderBottom: '1px solid var(--border)', borderRight: '1px solid var(--border)', textAlign: 'left', fontWeight: 700, fontSize: 12, color: 'var(--text-2)', whiteSpace: 'nowrap', background: 'var(--surface-2)' };
const td = { padding: '5px 10px', borderBottom: '1px solid var(--border)', borderRight: '1px solid var(--border)', fontSize: 12, color: 'var(--text-2)' };
const tdKr = { ...td, fontFamily: "'Noto Sans KR', sans-serif", fontWeight: 600, color: 'var(--text)' };
const tdBlank = { ...td, color: 'var(--text-3)', fontStyle: 'italic' };

const EXAMPLE_ROWS = [
  { _label: 'word', type: '', subtype: '', parent_word: '', word: 'manger', meaning: 'to eat', part_of_speech: 'verb', formality: '', tags: '' },
  { _label: 'phrase', type: 'child', subtype: 'phrase', parent_word: 'manger', word: 'bien manger', meaning: 'to eat well', part_of_speech: '', formality: 'informal', tags: 'food' },
  { _label: 'sentence', type: 'child', subtype: 'sentence', parent_word: 'manger', word: 'Je mange.', meaning: 'I eat.', part_of_speech: '', formality: 'formal', tags: 'food' },
  { _label: 'word', type: '', subtype: '', parent_word: '', word: 'beau', meaning: 'beautiful', part_of_speech: 'adjective', formality: '', tags: 'appearance' },
  { _label: 'sentence', type: 'child', subtype: 'sentence', parent_word: 'beau', word: "C'est beau!", meaning: "It's beautiful!", part_of_speech: '', formality: 'informal', tags: 'appearance' },
];

const ROW_COLORS = {
  word: { background: 'var(--surface)' },
  phrase: { background: 'var(--accent-soft)' },
  sentence: { background: 'var(--accent-soft)' },
};

const LABEL_STYLES = {
  word: { background: 'var(--surface-2)', color: 'var(--text-3)', border: '1px solid var(--border)' },
  phrase: { background: 'var(--accent-soft)', color: 'var(--accent-text)', border: '1px solid var(--accent-deep)' },
  sentence: { background: 'var(--accent-soft)', color: 'var(--accent-text)', border: '1px solid var(--accent-deep)' },
};

export default function Tools({ entries, onAddMany, flash, clearAll, onSaveLanguageConfig, theme, onSetTheme, font, onSetFont, accent, onSetAccent, displayName, onSetDisplayName }) {
  const [csvText, setCsvText] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [confirmWipe, setConfirmWipe] = useState(false);
  const [pendingImport, setPendingImport] = useState(null);
  const fileRef = useRef(null);
  const { language, tts_voice } = useLanguage();
  const { newPerDay, setNewPerDay } = useMeta();
  const [editingLang, setEditingLang] = useState(false);
  const [langDraft, setLangDraft] = useState('');
  const [allVoices, setAllVoices] = useState([]);
  const [voiceDraft, setVoiceDraft] = useState('');

  useEffect(() => {
    const load = () => setAllVoices(window.speechSynthesis?.getVoices() || []);
    load();
    window.speechSynthesis?.addEventListener('voiceschanged', load);
    return () => window.speechSynthesis?.removeEventListener('voiceschanged', load);
  }, []);

  const startEditLang = () => { setLangDraft(language); setVoiceDraft(tts_voice); setEditingLang(true); };
  const saveLang = () => {
    const entry = POPULAR_LANGUAGES.find(p => p.label.toLowerCase() === langDraft.trim().toLowerCase());
    onSaveLanguageConfig({ language: langDraft.trim(), tts_voice: voiceDraft, lang_code: entry?.lang_code || '' });
    setEditingLang(false);
    flash('Language settings saved', 'success');
  };

  const downloadExample = () => {
    const csv = [
      'id,type,subtype,parent_id,parent_word,word,meaning,part_of_speech,formality,notes,tags',
      ',,,,,manger,to eat,verb,,,',
      ',child,phrase,,manger,bien manger,to eat well,,informal,,food',
      ',child,sentence,,manger,Je mange.,I eat.,,formal,,food',
      ',,,,,beau,beautiful,adjective,,,appearance',
      ",child,sentence,,beau,C'est beau!,It's beautiful!,,informal,,appearance",
    ].join('\n');
    downloadFile('import_example.csv', csv);
  };

  const exportCSV = () => {
    downloadFile(`vocabulary_${todayKey()}.csv`, toCSV(entries));
    flash('Exported', 'success');
  };

  const onFile = (e) => {
    setSelectedFile(e.target.files?.[0] || null);
  };

  const clearImport = () => {
    setCsvText(''); setSelectedFile(null); setPendingImport(null);
    if (fileRef.current) fileRef.current.value = '';
  };

  const doImport = async (items) => {
    await onAddMany(items);
    clearImport();
    flash(`Imported ${items.length} ${items.length === 1 ? 'entry' : 'entries'}`, 'success');
  };

  const importCSV = async () => {
    try {
      let text = csvText.trim();
      if (!text && selectedFile) {
        text = await selectedFile.text();
      }
      // Strip UTF-8 BOM that Excel adds to CSV exports
      text = text.replace(/^﻿/, '');
      if (!text.trim()) { flash('No file or text to import', 'error'); return; }
      const wordsByHangul = new Map((entries ?? []).filter(e => e.type === 'word').map(e => [e.hangul, e.id]));
      const parsed = parseCSV(text, wordsByHangul);
      if (!parsed.length) { flash('No valid rows found. Make sure your file has a "word" column (or "hangul" for old exports).', 'error'); return; }
      const conflictWords = parsed.filter(e => e.type === 'word' && wordsByHangul.has(e.hangul));
      if (conflictWords.length > 0) {
        setPendingImport({ parsed, conflictWords });
        return;
      }
      await doImport(parsed);
    } catch (err) {
      console.error('Import error:', err);
      flash(`Import failed: ${err?.message || 'unknown error'}`, 'error');
    }
  };

  const norm = s => (s || '').toLowerCase().trim().replace(/\s+/g, ' ');

  const buildSkipped = (parsed, byHangulOnly) => {
    const existingWords = (entries ?? []).filter(e => e.type === 'word');
    const existingByHangul = new Map(existingWords.map(e => [e.hangul, e.id]));
    const existingExact = new Map(existingWords.map(e => [e.hangul + '|' + norm(e.meaning), e.id]));
    const skippedIds = new Set();
    const remappedIds = new Map();
    parsed.forEach(e => {
      if (e.type !== 'word') return;
      const existingId = byHangulOnly
        ? existingByHangul.get(e.hangul)
        : existingExact.get(e.hangul + '|' + norm(e.meaning));
      if (existingId) {
        skippedIds.add(e.id);
        remappedIds.set(e.id, existingId);
      }
    });
    return { skippedIds, remappedIds };
  };

  const importSkipDuplicates = async (byHangulOnly = false) => {
    if (!pendingImport) return;
    const { parsed } = pendingImport;
    const { skippedIds, remappedIds } = buildSkipped(parsed, byHangulOnly);
    const filtered = parsed
      .filter(e => !skippedIds.has(e.id))
      .map(e => (e.type === 'child' && remappedIds.has(e.parent_id))
        ? { ...e, parent_id: remappedIds.get(e.parent_id) }
        : e
      );
    await doImport(filtered);
  };

  const wipe = async () => {
    await eraseAllData();
    setConfirmWipe(false);
    flash('All data erased', 'success');
  };

  return (
    <>
      <PageHeader title="Settings" subtitle="Learning, language, AI and your data" />

      <div className="ks-card" style={{ padding: 24, marginBottom: 14 }}>
        <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>Your name</div>
        <p style={{ color: 'var(--text-2)', fontSize: 13, marginBottom: 16, marginTop: 0 }}>How Nexo greets you. Leave it empty to use the first name from your Google account.</p>
        <input
          key={displayName} className="ks-input" style={{ maxWidth: 320 }} defaultValue={displayName} placeholder="Your name" aria-label="Your name"
          onBlur={e => { if (e.target.value.trim() !== displayName) { onSetDisplayName(e.target.value); flash('Name saved', 'success'); } }}
          onKeyDown={e => { if (e.key === 'Enter') e.target.blur(); }}
        />
      </div>

      <div className="ks-card" style={{ padding: 24, marginBottom: 14 }}>
        <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>Colours</div>
        <p style={{ color: 'var(--text-2)', fontSize: 13, marginBottom: 16, marginTop: 0 }}>The palette and photo of the app. Combine it with any fonts below. Saved to your account.</p>
        <div className="ks-theme-grid" role="radiogroup" aria-label="Colours">
          {Object.keys(THEMES).map(id => [id, resolveTheme(id, null, accent)]).map(([id, t]) => (
            <button key={id} role="radio" aria-checked={theme === id} className={`ks-theme-opt${theme === id ? ' on' : ''}`} onClick={() => onSetTheme(id)}>
              <span className="ks-theme-swatch" style={{ background: t.bg }} aria-hidden="true">
                <span className="side" style={{ background: t.side, borderRight: `1px solid ${t.line}` }} />
                <span className="main">
                  <span className="hero" style={{ background: t.hero }} />
                  <span className="row"><i style={{ background: t.surface }} /><i style={{ background: t.tint1 }} /><i style={{ background: t.primary }} /></span>
                </span>
              </span>
              <b>{t.name}</b>
              <span>{t.description}</span>
            </button>
          ))}
        </div>
        {THEMES[theme]?.accents && (
          <div className="ks-accent">
            <div className="ks-accent-hd"><b>Accent</b><span>The highlight colour of {THEMES[theme].name}: menu, main buttons, streak and tags.</span></div>
            <div className="ks-accent-row" role="radiogroup" aria-label="Accent colour">
              {Object.entries(ACCENTS).map(([id, a]) => (
                <button key={id} role="radio" aria-checked={accent === id} className={`ks-accent-opt${accent === id ? ' on' : ''}`} onClick={() => onSetAccent(id)}>
                  <span className="dot" style={{ background: a.accent }} aria-hidden="true">
                    {accent === id && <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><polyline points="5 12.5 10 17 19 7" /></svg>}
                  </span>
                  {a.name}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="ks-card" style={{ padding: 24, marginBottom: 14 }}>
        <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>Fonts</div>
        <p style={{ color: 'var(--text-2)', fontSize: 13, marginBottom: 16, marginTop: 0 }}>Headings and text. Korean always uses Noto Sans KR.</p>
        <div className="ks-font-grid" role="radiogroup" aria-label="Fonts">
          {Object.entries(FONTS).map(([id, f]) => {
            const r = resolveTheme(theme, id, accent);
            return (
              <button key={id} role="radio" aria-checked={font === id} className={`ks-theme-opt ks-font-opt${font === id ? ' on' : ''}`} onClick={() => onSetFont(id)}>
                <span className="ks-font-sample" aria-hidden="true">
                  <span style={{ fontFamily: r.fontDisplay, fontWeight: r.displayWeight }}>Good morning</span>
                  <span style={{ fontFamily: r.fontBody }}>12 cards are ready for today.</span>
                </span>
                <b>{f.name}</b>
                <span>{f.description}</span>
              </button>
            );
          })}
        </div>
      </div>

      <AISettings />

      {/* ── Practice settings ── */}
      <div className="ks-card" style={{ padding: 24, marginBottom: 14 }}>
        <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>Practice</div>
        <p style={{ color: 'var(--text-2)', fontSize: 13, marginBottom: 16, marginTop: 0 }}>
          Total cards per session. Reviews go first; new cards fill the rest. Raising the limit immediately updates Today.
        </p>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <label style={{ fontSize: 13, color: 'var(--text-2)', whiteSpace: 'nowrap' }}>Cards per day</label>
          <input
            key={newPerDay}
            type="number" min="0" max="200" className="ks-input" style={{ width: 80 }}
            defaultValue={newPerDay}
            onBlur={e => { const v = parseInt(e.target.value, 10); if (!isNaN(v)) { setNewPerDay(v); flash(`Daily new-card limit set to ${v}`, 'success'); } }}
            onKeyDown={e => { if (e.key === 'Enter') e.target.blur(); }}
          />
        </div>
      </div>

      {/* ── Language settings ── */}
      <div className="ks-card" style={{ padding: 24, marginBottom: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: editingLang ? 16 : 0 }}>
          <div>
            <div style={{ fontSize: 16, fontWeight: 700 }}>Language</div>
            {!editingLang && <div style={{ fontSize: 13, color: 'var(--text-2)', marginTop: 2 }}>
              {language} · {tts_voice ? `Voice: ${tts_voice}` : 'No voice configured'}
            </div>}
          </div>
          {!editingLang && <button className="ks-btn-ghost" style={{ fontSize: 13 }} onClick={startEditLang}>Edit</button>}
        </div>
        {editingLang && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div>
              <div style={{ fontSize: 12, color: 'var(--text-3)', marginBottom: 6 }}>Language name</div>
              <input className="ks-input" value={langDraft} onChange={e => setLangDraft(e.target.value)} placeholder="e.g. Korean, Hebrew" />
            </div>
            <div>
              <div style={{ fontSize: 12, color: 'var(--text-3)', marginBottom: 6 }}>Pronunciation voice</div>
              <select className="ks-select" value={voiceDraft} onChange={e => setVoiceDraft(e.target.value)}>
                <option value="">No voice / skip pronunciation</option>
                {allVoices.map(v => <option key={v.name} value={v.name}>{v.name} ({v.lang})</option>)}
              </select>
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button className="ks-btn" onClick={saveLang} disabled={!langDraft.trim()}>Save</button>
              <button className="ks-btn-ghost" onClick={() => setEditingLang(false)}>Cancel</button>
            </div>
          </div>
        )}
      </div>

      {/* ── Export ── */}
      <div className="ks-card" style={{ padding: 24, marginBottom: 14 }}>
        <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>Export — back up your data</div>
        <p style={{ color: 'var(--text-2)', fontSize: 13, marginBottom: 16, marginTop: 0 }}>
          Download all {entries.length} {entries.length === 1 ? 'entry' : 'entries'} as CSV. Do this weekly.
        </p>
        <button className="ks-btn" onClick={exportCSV} disabled={!entries.length}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
          Download CSV
        </button>
      </div>

      {/* ── Import ── */}
      <div className="ks-card" style={{ padding: 24, marginBottom: 14 }}>
        <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Import CSV</div>

        {/* ── Guide ── */}
        <details style={{ marginBottom: 20, padding: 16, background: 'var(--surface-2)', borderRadius: 8, border: '1px solid var(--border)' }}>
          <summary style={{ fontSize: 13, fontWeight: 700, cursor: 'pointer' }}>How to structure your file</summary>
          <div style={{ marginTop: 10 }}>

          {/* Rule callouts */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 14 }}>
            <div style={{ fontSize: 12, color: 'var(--text-2)', display: 'flex', gap: 8, alignItems: 'flex-start' }}>
              <span style={{ fontWeight: 700, color: 'var(--text-3)', flexShrink: 0 }}>id, parent_id</span>
              <span>Always leave these two columns <strong>completely blank</strong>. The system creates them automatically — you never need to fill them in.</span>
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-2)', display: 'flex', gap: 8, alignItems: 'flex-start' }}>
              <span style={{ fontWeight: 700, color: 'var(--text-3)', flexShrink: 0 }}>Word row</span>
              <span>Leave <code>type</code>, <code>subtype</code>, and <code>parent_word</code> blank. Just fill in <code>word</code> and <code>meaning</code> (and optionally the rest).</span>
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-2)', display: 'flex', gap: 8, alignItems: 'flex-start' }}>
              <span style={{ fontWeight: 700, color: 'var(--accent-text)', flexShrink: 0 }}>Phrase / sentence</span>
              <span>Set <code>type=child</code>, <code>subtype=phrase</code> or <code>sentence</code>, and <strong>parent_word</strong> = the exact word text of the parent (copy it from the word row above).</span>
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-2)', display: 'flex', gap: 8, alignItems: 'flex-start' }}>
              <span style={{ fontWeight: 700, color: 'var(--text-3)', flexShrink: 0 }}>tags</span>
              <span>Multiple tags: separate with commas inside the cell — e.g. <code>food, daily, verb</code></span>
            </div>
          </div>

          {/* Example table */}
          <div style={{ overflowX: 'auto', borderRadius: 6, border: '1px solid var(--border)' }}>
            <table style={{ borderCollapse: 'collapse', width: '100%', minWidth: 560 }}>
              <thead>
                <tr>
                  <th style={{ ...th, borderLeft: 'none' }}>row type</th>
                  <th style={th}>type</th>
                  <th style={th}>subtype</th>
                  <th style={th}>parent_word</th>
                  <th style={th}>word ✱</th>
                  <th style={th}>meaning</th>
                  <th style={th}>part_of_speech</th>
                  <th style={th}>formality</th>
                  <th style={{ ...th, borderRight: 'none' }}>tags</th>
                </tr>
              </thead>
              <tbody>
                {EXAMPLE_ROWS.map((row, i) => (
                  <tr key={i} style={{ ...ROW_COLORS[row._label] }}>
                    {/* Row type label */}
                    <td style={{ ...td, borderLeft: 'none' }}>
                      <span style={{ ...LABEL_STYLES[row._label], fontSize: 10, fontWeight: 700,
                        padding: '2px 7px', borderRadius: 10, display: 'inline-block',
                        textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                        {row._label}
                      </span>
                    </td>
                    <td style={row.type ? td : tdBlank}>{row.type || 'blank'}</td>
                    <td style={row.subtype ? td : tdBlank}>{row.subtype || 'blank'}</td>
                    <td style={row.parent_word ? { ...tdKr, color: 'var(--accent-text)' } : tdBlank}>
                      {row.parent_word || 'blank'}
                    </td>
                    <td style={tdKr}>{row.word}</td>
                    <td style={td}>{row.meaning}</td>
                    <td style={row.part_of_speech ? td : tdBlank}>{row.part_of_speech || 'blank'}</td>
                    <td style={row.formality ? td : tdBlank}>{row.formality || 'blank'}</td>
                    <td style={{ ...(row.tags ? td : tdBlank), borderRight: 'none' }}>{row.tags || 'blank'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div style={{ fontSize: 12.5, color: 'var(--text-2)', marginTop: 8 }}>
            ✱ <code>word</code> is the only required column. All others are optional.
            The <code>id</code> and <code>parent_id</code> columns must exist in the file header but always stay blank.
          </div>

          <button className="ks-btn-ghost" style={{ fontSize: 12, marginTop: 12 }} onClick={downloadExample}>
            ↓ Download this as example.csv
          </button>
          </div>
        </details>

        {/* ── File picker ── */}
        <input ref={fileRef} type="file" accept=".csv,text/csv" onChange={onFile} style={{ display: 'none' }} />
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 14 }}>
          <button className="ks-btn-ghost" style={{ fontSize: 13 }} onClick={() => fileRef.current?.click()}>
            Choose file
          </button>
          {selectedFile
            ? <span style={{ fontSize: 13, color: 'var(--text-2)', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                {selectedFile.name}
              </span>
            : <span style={{ fontSize: 13, color: 'var(--text-3)' }}>No file chosen</span>}
        </div>

        {/* ── Paste ── */}
        <div style={{ fontSize: 12, color: 'var(--text-3)', marginBottom: 6, textAlign: 'center' }}>— or paste CSV text directly —</div>
        <textarea className="ks-textarea" style={{ minHeight: 100 }}
          value={csvText} onChange={e => setCsvText(e.target.value)}
          placeholder="id,type,subtype,parent_id,parent_word,word,meaning…" />

        {pendingImport && (
          <div style={{ marginTop: 12, padding: 14, background: 'var(--amber-soft, #fef3c7)', borderRadius: 8, border: '1px solid var(--amber)' }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--amber)', marginBottom: 6 }}>
              {pendingImport.conflictWords.length} {pendingImport.conflictWords.length === 1 ? 'word' : 'words'} already in your vocabulary
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-2)', marginBottom: 12 }}>
              {pendingImport.conflictWords.slice(0, 8).map(e => e.hangul).join(', ')}
              {pendingImport.conflictWords.length > 8 ? ` and ${pendingImport.conflictWords.length - 8} more` : ''}
              {' '}— same word can have different meanings, or this may be an accidental re-import.
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button className="ks-btn" onClick={() => doImport(pendingImport.parsed)}>
                Import all {pendingImport.parsed.length}
              </button>
              <button className="ks-btn-ghost" onClick={() => importSkipDuplicates(true)}>
                Skip words I already have
              </button>
              <button className="ks-btn-ghost" onClick={() => importSkipDuplicates(false)}>
                Skip exact matches only
              </button>
              <button className="ks-btn-ghost" onClick={() => setPendingImport(null)}>Cancel</button>
            </div>
          </div>
        )}

        {!pendingImport && (
          <div style={{ marginTop: 12, display: 'flex', gap: 10 }}>
            <button className="ks-btn" onClick={importCSV} disabled={!csvText.trim() && !selectedFile}>Import</button>
            <button className="ks-btn-ghost" onClick={clearImport}>Clear</button>
          </div>
        )}
      </div>

      {/* ── Danger zone ── */}
      <div className="ks-card" style={{ padding: 24, background: 'var(--red-soft)', borderColor: '#fecaca' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color: 'var(--red)' }}><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
          <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--red)' }}>Danger zone</div>
        </div>
        <p style={{ color: 'var(--text-2)', fontSize: 13, marginBottom: 14, marginTop: 0 }}>
          Deletes everything you added: words, grammar, songs, writing, tracker, library and imported books, plus your streak, on this device and in your account. Settings stay. There is no undo: export your words first.
        </p>
        {!confirmWipe ? (
          <button className="ks-btn-danger" onClick={() => setConfirmWipe(true)}>Erase all data</button>
        ) : (
          <div style={{ display: 'flex', gap: 10 }}>
            <button className="ks-btn" style={{ background: 'var(--red)', borderColor: 'var(--red)' }} onClick={wipe}>Yes, erase everything</button>
            <button className="ks-btn-ghost" onClick={() => setConfirmWipe(false)}>Cancel</button>
          </div>
        )}
      </div>
    </>
  );
}
