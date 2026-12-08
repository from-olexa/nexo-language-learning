import React, { useState, useMemo } from 'react';
import Field from '../../components/ui/Field';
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
    <div className="ks-card" style={{ padding: 28 }}>
      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        <button
          className={mode === 'structured' ? 'ks-btn' : 'ks-btn-ghost'}
          style={{ fontSize: 13, padding: '5px 14px' }}
          onClick={() => setMode('structured')}
        >Structured</button>
        <button
          className={mode === 'ai' ? 'ks-btn' : 'ks-btn-ghost'}
          style={{ fontSize: 13, padding: '5px 14px' }}
          onClick={() => setMode('ai')}
          title={!apiKey ? 'Add an AI key in Settings to use this feature' : undefined}
        >AI enrich</button>
      </div>

      {mode === 'structured' ? (
        <Field label='Paste — words on any line, children start with "p |" (phrase) or "s |" (sentence)'>
          <div style={{ fontSize: 12, color: 'var(--text-3)', marginBottom: 8, fontFamily: 'monospace', lineHeight: 1.6 }}>
            word: <code>word | meaning | pos | formality | notes | tags</code><br/>
            phrase: <code>&nbsp;&nbsp;p | word | meaning | formality | notes | tags</code><br/>
            sentence: <code>&nbsp;&nbsp;s | word | translation</code>
          </div>
          <textarea
            className="ks-textarea"
            style={{ minHeight: 240, fontSize: 14, fontFamily: 'JetBrains Mono, ui-monospace, monospace' }}
            value={text}
            onChange={e => refresh(e.target.value)}
            placeholder={example}
            spellCheck={false}
          />
        </Field>
      ) : !apiKey ? (
        <div style={{ padding: '20px 0', color: 'var(--text-3)', fontSize: 13 }}>
          Add an AI API key in <strong>Settings</strong> to use AI enrichment.
        </div>
      ) : (
        <Field label="Paste bare words — one per line. AI fills in meaning, POS, formality, and 2 example sentences.">
          <textarea
            className="ks-textarea"
            style={{ minHeight: 200, fontSize: 15, fontFamily: "'Noto Sans KR', sans-serif" }}
            value={aiText}
            onChange={e => { setAiText(e.target.value); setAiError(''); setAiResults([]); }}
            placeholder={"먹다\n사랑\n학교\n가다"}
            spellCheck={false}
            lang="ko"
          />
          {aiError && (
            <div style={{ color: 'var(--red)', fontSize: 13, marginTop: 6 }}>{aiError}</div>
          )}
          <div style={{ marginTop: 10 }}>
            <button
              className="ks-btn"
              onClick={handleEnrich}
              disabled={aiLoading || !aiText.trim()}
            >
              {aiLoading ? 'Enriching…' : 'Enrich'}
            </button>
          </div>
        </Field>
      )}

      {displayResults.length > 0 && (
        <div style={{ marginTop: 16 }}>
          <div className="ks-label">
            Preview · {validEntries.length} valid{errors.length ? ` · ${errors.length} error${errors.length === 1 ? '' : 's'}` : ''}
          </div>
          <div className="ks-card-flat" style={{ maxHeight: 320, overflowY: 'auto', marginTop: 8 }}>
            {displayResults.map((r, i) => {
              if (!r.ok) {
                return (
                  <div key={i} style={{ padding: '10px 14px', background: 'var(--red-soft)', borderBottom: '1px solid var(--border)', fontSize: 12 }}>
                    <span style={{ color: 'var(--red)', fontWeight: 600 }}>line {r.lineNum}:</span>{' '}
                    <span style={{ color: 'var(--text-2)' }}>{r.error}</span>{' '}
                    <code style={{ color: 'var(--text-3)' }}>{r.raw?.trim()}</code>
                  </div>
                );
              }
              const e = r.entry;
              const isChild = e.type === 'child';
              if (isChild) {
                return (
                  <div key={i} className="ks-child-row">
                    <span className="ks-num">L{r.lineNum}</span>
                    <span className="ks-child-tree">↳</span>
                    <span className="ks-accent-bar new" />
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap', minWidth: 0 }}>
                      <span className="ks-row-hangul child">{e.hangul}</span>
                      <span style={{ fontSize: 13, color: 'var(--text-2)' }}>{e.meaning}</span>
                    </div>
                    <span className={`ks-type-pill ${e.subtype}`}>{e.subtype}</span>
                    <span />
                  </div>
                );
              }
              return (
                <div key={i} className="ks-word-row">
                  <span className="ks-num">L{r.lineNum}</span>
                  <span className="ks-accent-bar new" />
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap', minWidth: 0 }}>
                    <span className="ks-row-hangul">{e.hangul}</span>
                    {existingHangul.has(e.hangul) && (
                      <span title="Word already in your vocabulary" style={{ fontSize: 10, padding: '1px 6px', borderRadius: 8, background: 'var(--amber-soft, #fef3c7)', color: 'var(--amber)', border: '1px solid var(--amber)', fontWeight: 700 }}>exists</span>
                    )}
                    <span style={{ fontSize: 14, color: 'var(--text-2)' }}>{e.meaning}</span>
                  </div>
                  <span className="ks-type-pill word">word</span>
                  {e.formality && <span className="ks-formality">{FORMALITY_SHORT(e.formality)}</span>}
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div style={{ marginTop: 20, display: 'flex', gap: 10 }}>
        <button className="ks-btn" onClick={doImport} disabled={!validEntries.length}>
          Import {validEntries.length || ''}
        </button>
        <button className="ks-btn-ghost" onClick={doClear}>Clear</button>
      </div>
    </div>
  );
}
