import React, { useState, useMemo } from 'react';
import '../../styles/ds-words-form.css';
import { parseIndentedBulk } from '../../lib/parsers';
import { FORMALITY_SHORT } from '../../constants';
import { useAISettings } from '../../hooks/useAISettings';
import { useLanguage } from '../../contexts/LanguageContext';
import { enrichWords } from '../../lib/ai';
import { createEntry } from '../../lib/srs';

export default function BulkPaste({ onImport, entries = [] }) {
  const { apiKey, provider } = useAISettings();
  const { language } = useLanguage();

  const [mode, setMode] = useState('structured');
  const [text, setText] = useState('');
  const [results, setResults] = useState([]);
  const [aiText, setAiText] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');
  const [aiResults, setAiResults] = useState([]);

  const existingHangul = useMemo(() =>
    new Set(entries.filter(e => e.type === 'word').map(e => e.hangul)),
    [entries]
  );

  const refresh = (t) => {
    setText(t);
    setResults(t.trim() ? parseIndentedBulk(t) : []);
  };

  const handleEnrich = async () => {
    const words = aiText.split('\n').map(w => w.trim()).filter(Boolean);
    if (!words.length) return;
    setAiLoading(true);
    setAiError('');
    setAiResults([]);
    try {
      const enriched = await enrichWords(provider, apiKey, language, words);
      const flat = [];
      enriched.forEach((item, idx) => {
        const word = createEntry({
          type: 'word',
          hangul: item.hangul,
          meaning: item.meaning,
          part_of_speech: item.part_of_speech || '',
          formality: item.formality || '',
        });
        flat.push({ ok: true, entry: word, lineNum: idx + 1 });
        (item.sentences || []).forEach(s => {
          flat.push({
            ok: true,
            entry: createEntry({ type: 'child', subtype: 'sentence', parent_id: word.id, hangul: s.hangul, meaning: s.meaning }),
            lineNum: idx + 1,
          });
        });
      });
      setAiResults(flat);
    } catch (e) {
      setAiError(e.message || 'AI enrichment failed');
    } finally {
      setAiLoading(false);
    }
  };

  const displayResults = mode === 'ai' ? aiResults : results;
  const validEntries = displayResults.filter(r => r.ok).map(r => r.entry);
  const errors = displayResults.filter(r => !r.ok);

  const doImport = () => {
    if (!validEntries.length) return;
    onImport(validEntries);
    setText(''); setResults([]);
    setAiText(''); setAiResults([]); setAiError('');
  };

  const doClear = () => {
    setText(''); setResults([]);
    setAiText(''); setAiResults([]); setAiError('');
  };

  const example = `manger | to eat | verb | | | food, basics
p | bien manger | to eat well
s | Je mange. | I eat.
beau | beautiful | adjective | | | appearance
p | C'est beau! | It's beautiful! | casual`;

  return (
    <div className="ks-bp">
      <section className="ks-card ks-bp-card">
        <div className="ks-bp-segment" role="tablist" aria-label="Import mode">
          <button role="tab" aria-selected={mode === 'structured'} className={mode === 'structured' ? 'on' : ''} onClick={() => setMode('structured')}>Paste a list</button>
          <button role="tab" aria-selected={mode === 'ai'} className={mode === 'ai' ? 'on' : ''} onClick={() => setMode('ai')}>AI fills it in</button>
        </div>

        {mode === 'structured' ? (
          <>
            <div className="ks-bp-help">
              <div><span className="ks-wf-label">Word</span><code>word | meaning | type | formality | notes | tags</code></div>
              <div><span className="ks-wf-label">Phrase</span><code>p | phrase | meaning | formality | notes | tags</code></div>
              <div><span className="ks-wf-label">Sentence</span><code>s | sentence | translation</code></div>
              <p className="ks-wf-hint">Lines starting with “p |” or “s |” attach to the word above them.</p>
            </div>
            <textarea
              className="ks-wf-input ks-bp-text ks-bp-mono"
              value={text}
              onChange={e => refresh(e.target.value)}
              placeholder={example}
              spellCheck={false}
              aria-label="Words to import"
            />
          </>
        ) : !apiKey ? (
          <p className="ks-wf-hint ks-bp-nokey">Add an AI API key in Settings → AI Settings to let AI add meanings, types and two example sentences for each word.</p>
        ) : (
          <>
            <p className="ks-wf-hint">One Korean word per line. AI adds the meaning, type, formality and two example sentences.</p>
            <textarea
              className="ks-wf-input ks-bp-text ks-kr"
              value={aiText}
              onChange={e => { setAiText(e.target.value); setAiError(''); setAiResults([]); }}
              placeholder={"먹다\n사랑\n학교\n가다"}
              spellCheck={false}
              lang="ko"
              aria-label="Words for AI"
            />
            {aiError && <div className="ks-wf-error" role="alert">{aiError}</div>}
            <div><button className="ks-btn" onClick={handleEnrich} disabled={aiLoading || !aiText.trim()}>{aiLoading ? 'Filling in…' : 'Fill in with AI'}</button></div>
          </>
        )}

        <div className="ks-bp-actions">
          <button className="ks-btn-ghost" onClick={doClear} disabled={!text && !aiText}>Clear</button>
          <button className="ks-btn" onClick={doImport} disabled={!validEntries.length}>
            {validEntries.length ? `Import ${validEntries.length}` : 'Import'}
          </button>
        </div>
      </section>

      <section className="ks-card ks-bp-card ks-bp-preview" aria-label="Preview">
        <div className="ks-td-hd">
          <h3>Preview</h3>
          <span className="ks-td-lbl">{validEntries.length} ready{errors.length ? ` · ${errors.length} ${errors.length === 1 ? 'problem' : 'problems'}` : ''}</span>
        </div>
        {displayResults.length === 0 && <p className="ks-wf-hint">Your words show up here as you paste.</p>}
        <div className="ks-bp-list">
          {displayResults.map((r, i) => {
            if (!r.ok) {
              return (
                <div key={i} className="ks-bp-row bad">
                  <span className="ks-bp-line">Line {r.lineNum}</span>
                  <span>{r.error} <code>{r.raw?.trim()}</code></span>
                </div>
              );
            }
            const e = r.entry;
            const isChild = e.type === 'child';
            return (
              <div key={i} className={`ks-bp-row${isChild ? ' child' : ''}`}>
                <span className={`ks-kr ks-bp-ko${isChild ? ' child' : ''}`}>{isChild ? '↳ ' : ''}{e.hangul}</span>
                <span className="ks-bp-m">{e.meaning}</span>
                <span className="ks-bp-tags">
                  {!isChild && existingHangul.has(e.hangul) && <span className="ks-td-tag warn" title="Already in your words">exists</span>}
                  {e.formality && <span className="ks-td-tag">{FORMALITY_SHORT(e.formality)}</span>}
                  <span className={`ks-td-tag${isChild ? '' : ' new'}`}>{isChild ? e.subtype : (e.part_of_speech || 'word')}</span>
                </span>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
