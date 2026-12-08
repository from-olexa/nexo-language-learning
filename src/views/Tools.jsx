import React, { useState, useRef, useEffect } from 'react';
import PageHeader from '../components/PageHeader';
import { toCSV, parseCSV, downloadFile } from '../lib/parsers';
import { syncNow } from '../lib/cloudSync';
import { supabase } from '../lib/supabase';
import { useLanguage } from '../contexts/LanguageContext';
import { useMeta } from '../hooks/useMeta';
import { POPULAR_LANGUAGES } from '../constants';
import AISettings from './AISettings';

const th = { padding: '6px 10px', borderBottom: '1px solid var(--border)', borderRight: '1px solid var(--border)', textAlign: 'left', fontWeight: 700, fontSize: 11, color: 'var(--text-3)', whiteSpace: 'nowrap', background: 'var(--surface-2)' };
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

export default function Tools({ entries, onAddMany, flash, clearAll, onSaveLanguageConfig }) {
  const [csvText, setCsvText] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [confirmWipe, setConfirmWipe] = useState(false);
  const [syncing, setSyncing] = useState(false);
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
    downloadFile(`vocabulary_${new Date().toISOString().slice(0, 10)}.csv`, toCSV(entries));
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
    await clearAll();
    setConfirmWipe(false);
    flash('All data cleared', 'success');
  };

  return (
    <>
      <PageHeader title="Tools & backup" />

      <AISettings />

      {/* ── Practice settings ── */}
      <div className="ks-card" style={{ padding: 24, marginBottom: 14 }}>
        <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>Practice</div>
        <p style={{ color: 'var(--text-2)', fontSize: 13, marginBottom: 16, marginTop: 0 }}>
          Total cards per session. Reviews go first; new cards fill the rest. Raising the limit immediately updates Today and Stats.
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

      {/* ── Sync ── */}
      {supabase && (
        <div className="ks-card" style={{ padding: 24, marginBottom: 14 }}>
          <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>Sync</div>
          <p style={{ color: 'var(--text-2)', fontSize: 13, marginBottom: 16, marginTop: 0 }}>
            Force a full push of all local data to the cloud, then pull back. Use this if your data looks out of sync across devices.
          </p>
          <button className="ks-btn" onClick={async () => {
            setSyncing(true);
            try { await syncNow(); flash('Sync complete', 'success'); }
            catch (e) { flash(`Sync failed: ${e.message}`, 'error'); }
            finally { setSyncing(false); }
          }} disabled={syncing}>
            {syncing ? 'Syncing…' : '↕ Sync now'}
          </button>
        </div>
      )}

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
        <div style={{ marginBottom: 20, padding: 16, background: 'var(--surface-2)', borderRadius: 8, border: '1px solid var(--border)' }}>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 10 }}>How to structure your file</div>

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
          <div style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 8 }}>
            ✱ <code>word</code> is the only required column. All others are optional.
            The <code>id</code> and <code>parent_id</code> columns must exist in the file header but always stay blank.
          </div>

          <button className="ks-btn-ghost" style={{ fontSize: 12, marginTop: 12 }} onClick={downloadExample}>
            ↓ Download this as example.csv
          </button>
        </div>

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
          Permanently delete every entry. There is no undo. Export first.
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
