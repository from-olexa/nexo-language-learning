import React, { useState, useCallback, useEffect, useRef } from 'react';
import WordForm from '../Vocabulary/WordForm';
import LyricLine from './LyricLine';
import YouTubePlayer, { extractYouTubeId } from './YouTubePlayer';
import { parseTags } from '../../lib/parsers';
import { uuid, nowISO } from '../../lib/utils';
import { useAISettings } from '../../hooks/useAISettings';
import { useLanguage } from '../../contexts/LanguageContext';
import { extractVocabFromLyrics } from '../../lib/ai';
import { createEntry } from '../../lib/srs';

const isSectionLabel = (t) =>
  /^\[.+\]$/.test(t.trim()) ||
  /^(verse|chorus|bridge|intro|outro|hook|refrain|pre-?chorus|post-?chorus)\s*[\d:]*$/i.test(t.trim());

export default function SongEditor({ song, onSave, onBack, onSaveWord, flash }) {
  const { apiKey, provider } = useAISettings();
  const { language } = useLanguage();

  const [isDirty, setIsDirty] = useState(false);
  const [title, setTitle] = useState(song?.title || '');
  const [artist, setArtist] = useState(song?.artist || '');
  const [level, setLevel] = useState(song?.level || '');
  const [tagsStr, setTagsStr] = useState((song?.tags || []).join(', '));
  const [lines, setLines] = useState(song?.lines || []);
  const [progressLine, setProgressLine] = useState(song?.progressLine ?? -1);
  const [pasteText, setPasteText] = useState('');
  const [pasteMode, setPasteMode] = useState(!song?.lines?.length);
  const [youtubeUrl, setYoutubeUrl] = useState(song?.youtube_url || '');
  const [playerOpen, setPlayerOpen] = useState(false); // user must click ▶ Play to start
  const [addVocabOpen, setAddVocabOpen] = useState(false);
  const [editingWord, setEditingWord] = useState(null); // null = add mode, { word, children } = edit mode
  const [prefillHangul, setPrefillHangul] = useState('');
  const [addedWords, setAddedWords] = useState([]); // stores full word entries
  const [isMobile, setIsMobile] = useState(() => window.innerWidth < 640);
  const headerRef = useRef(null);
  const [headerH, setHeaderH] = useState(130);

  const [extractLoading, setExtractLoading] = useState(false);
  const [extractError, setExtractError] = useState('');
  const [extractCandidates, setExtractCandidates] = useState([]);
  const [extractSelected, setExtractSelected] = useState(new Set());
  const [extractOpen, setExtractOpen] = useState(false);

  useEffect(() => {
    const h = () => setIsMobile(window.innerWidth < 640);
    window.addEventListener('resize', h);
    return () => window.removeEventListener('resize', h);
  }, []);

  useEffect(() => {
    if (!headerRef.current) return;
    const ro = new ResizeObserver(() => {
      if (headerRef.current) setHeaderH(headerRef.current.offsetHeight + 4);
    });
    ro.observe(headerRef.current);
    return () => ro.disconnect();
  }, []);

  const parseLines = () => {
    setIsDirty(true);
    setLines(pasteText.split('\n').map(l => l.trim()).filter(Boolean)
      .map(l => ({ id: uuid(), korean: l, english: '', isSection: isSectionLabel(l) })));
    setPasteMode(false); setPasteText('');
  };

  const updLine = useCallback((i, patch) => { setIsDirty(true); setLines(arr => arr.map((l, j) => j === i ? { ...l, ...patch } : l)); }, []);
  const addLine = () => { setIsDirty(true); setLines(arr => [...arr, { id: uuid(), korean: '', english: '', isSection: false }]); };
  const delLine = (i) => { setIsDirty(true); setLines(arr => arr.filter((_, j) => j !== i)); };

  const save = async () => {
    await onSave({ id: song?.id || uuid(), date_added: song?.date_added || nowISO(), title: title.trim(), artist: artist.trim(), level, tags: parseTags(tagsStr), lines, progressLine, youtube_url: youtubeUrl.trim() });
    setIsDirty(false);
    flash('Song saved', 'success');
  };

  const handleBack = () => {
    if (isDirty && !window.confirm('You have unsaved changes. Leave anyway?')) return;
    onBack();
  };

  const handleAddToVocab = () => {
    setPrefillHangul(window.getSelection()?.toString().trim() || '');
    setEditingWord(null);
    setAddVocabOpen(true);
  };

  const handleEditWord = (word) => {
    setEditingWord({ word, children: [] });
    setAddVocabOpen(true);
  };

  const handleSaveWord = (word, children) => {
    onSaveWord(word, children);
    setAddedWords(prev => {
      const idx = prev.findIndex(w => w.id === word.id);
      return idx >= 0 ? prev.map((w, i) => i === idx ? word : w) : [...prev, word];
    });
    flash(`${editingWord ? 'Updated' : 'Added'} "${word.hangul}"`, 'success');
    setEditingWord(null);
    setAddVocabOpen(false);
  };

  const handleExtract = async () => {
    if (!apiKey) { setExtractError('Add an AI API key in Settings to use this feature.'); return; }
    const lyricsText = lines.filter(l => !l.isSection && l.korean).map(l => l.korean).join('\n');
    if (!lyricsText) return;
    setExtractLoading(true);
    setExtractError('');
    try {
      const vocab = await extractVocabFromLyrics(provider, apiKey, language, lyricsText);
      const addedHangul = new Set(addedWords.map(w => w.hangul));
      const filtered = vocab.filter(v => !addedHangul.has(v.hangul));
      setExtractCandidates(filtered);
      setExtractSelected(new Set(filtered.map((_, i) => i)));
      setExtractOpen(true);
    } catch (e) {
      setExtractError(e.message || 'Extraction failed');
    } finally {
      setExtractLoading(false);
    }
  };

  const handleAddExtracted = () => {
    const toAdd = extractCandidates.filter((_, i) => extractSelected.has(i));
    const newWords = toAdd.map(c => createEntry({
      type: 'word', hangul: c.hangul, meaning: c.meaning,
      part_of_speech: c.part_of_speech || '', formality: c.formality || '',
    }));
    newWords.forEach(w => onSaveWord(w, []));
    setAddedWords(prev => [...prev, ...newWords]);
    setExtractOpen(false);
    setExtractCandidates([]);
    if (newWords.length) flash(`Added ${newWords.length} word${newWords.length === 1 ? '' : 's'}`, 'success');
  };

  const hasVideo = !!extractYouTubeId(youtubeUrl);
  const lyricLineCount = lines.filter(l => !l.isSection).length;

  // Progress: count only actual lyric lines (no section headers)
  const progressDisplay = progressLine < 0
    ? 0
    : lines.slice(0, progressLine + 1).filter(l => !l.isSection).length;

  const goNextLyric = () => {
    let i = progressLine + 1;
    while (i < lines.length && lines[i].isSection) i++;
    if (i < lines.length) setProgressLine(i);
  };
  const goPrevLyric = () => {
    let i = progressLine - 1;
    while (i >= 0 && lines[i].isSection) i--;
    setProgressLine(Math.max(-1, i));
  };
  const lyricNumToIndex = (num) => {
    if (!lines.length || lyricLineCount === 0) return 0;
    const clamped = Math.max(1, Math.min(num, lyricLineCount));
    let count = 0;
    for (let i = 0; i < lines.length; i++) {
      if (!lines[i].isSection) { count++; if (count === clamped) return i; }
    }
    return lines.length - 1;
  };

  return (
    <div>
      {/* ── Sticky header ── */}
      <div ref={headerRef} style={{ position: 'sticky', top: 0, zIndex: 20, background: 'var(--bg)',
        paddingTop: 10, paddingBottom: 10, borderBottom: '1.5px solid var(--border)', marginBottom: 16 }}>

        {/* Row 1: Back + Save side by side */}
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 10 }}>
          <button className="ks-btn-ghost" onClick={handleBack}>← Back</button>
          <button className="ks-btn" onClick={save}>Save</button>
        </div>

        {/* Row 2+: when player open → video LEFT, all info RIGHT (as a column).
                   When player closed → just the info column, full width. */}
        <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>

          {/* Video player — left column, desktop only */}
          {playerOpen && hasVideo && !isMobile && (
            <div style={{ width: 260, aspectRatio: '16/9', borderRadius: 8,
              overflow: 'hidden', background: '#000', flexShrink: 0 }}>
              <YouTubePlayer url={youtubeUrl} height="100%" autoplay />
            </div>
          )}

          {/* Info column — 3 lines: title / artist / everything else */}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8, minWidth: 0 }}>
            {/* Line 1: Song title */}
            <input className="ks-input" style={{ fontSize: 15, fontWeight: 700 }}
              value={title} onChange={e => { setIsDirty(true); setTitle(e.target.value); }} placeholder="Song title" />

            {/* Line 2: Artist */}
            <input className="ks-input" style={{ fontSize: 13 }}
              value={artist} onChange={e => { setIsDirty(true); setArtist(e.target.value); }} placeholder="Artist" />

            {/* Line 3: Level + YouTube URL + Play/Hide */}
            <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
              <select className="ks-select" style={{ width: 'auto', fontSize: 13 }}
                value={level} onChange={e => { setIsDirty(true); setLevel(e.target.value); }}>
                <option value="">Level —</option>
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
              <input className="ks-input" style={{ flex: 1, minWidth: 100, fontSize: 12 }}
                value={youtubeUrl} onChange={e => { setIsDirty(true); setYoutubeUrl(e.target.value); }}
                placeholder="YouTube / YT Music URL" />
              {hasVideo && (
                playerOpen
                  ? <button className="ks-btn-ghost" style={{ fontSize: 12, flexShrink: 0 }}
                      onClick={() => setPlayerOpen(false)}>✕ Hide</button>
                  : <button className="ks-btn" style={{ fontSize: 12, padding: '5px 12px', flexShrink: 0 }}
                      onClick={() => setPlayerOpen(true)}>▶ Play</button>
              )}
            </div>

            {/* Mobile only: video below the URL row */}
            {playerOpen && hasVideo && isMobile && (
              <div style={{ width: '100%', aspectRatio: '16/9', borderRadius: 8,
                overflow: 'hidden', background: '#000' }}>
                <YouTubePlayer url={youtubeUrl} height="100%" autoplay />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Main layout ── */}
      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 200px', gap: 14, alignItems: 'start' }}>

        {/* LEFT: lyrics */}
        <div style={{ minWidth: 0 }}>
          {pasteMode ? (
            <div className="ks-card" style={{ padding: 20 }}>
              <div style={{ fontSize: 13, color: 'var(--text-2)', marginBottom: 10 }}>
                Paste lyrics — one line per row. Section labels like <code>[Chorus]</code> are auto-detected.
              </div>
              <textarea className="ks-textarea" style={{ minHeight: 240, fontFamily: "'Noto Sans KR', sans-serif" }}
                value={pasteText} onChange={e => setPasteText(e.target.value)}
                placeholder="[Verse 1]&#10;가나다라마바사&#10;&#10;[Chorus]&#10;아자차카타파하" lang="ko" />
              <div style={{ display: 'flex', gap: 10, marginTop: 12 }}>
                <button className="ks-btn" onClick={parseLines} disabled={!pasteText.trim()}>Parse into lines</button>
                {lines.length > 0 && <button className="ks-btn-ghost" onClick={() => setPasteMode(false)}>Cancel</button>}
              </div>
            </div>
          ) : (
            <div>
              {(() => {
                let lyricIdx = 0;
                return lines.map((line, i) => {
                  if (!line.isSection) lyricIdx++;
                  return (
                    <LyricLine
                      key={line.id}
                      line={line}
                      lyricIndex={line.isSection ? null : lyricIdx}
                      isProgress={i === progressLine}
                      onUpdate={patch => updLine(i, patch)}
                      onDelete={() => delLine(i)}
                    />
                  );
                });
              })()}
              <div style={{ marginTop: 10, display: 'flex', gap: 8 }}>
                <button className="ks-btn-ghost" style={{ fontSize: 13 }} onClick={addLine}>+ Add line</button>
                <button className="ks-btn-ghost" style={{ fontSize: 13 }} onClick={() => setPasteMode(true)}>⬆ Re-paste</button>
              </div>
            </div>
          )}
        </div>

        {/* RIGHT: vocab + progress — sticky just below the header */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10,
          ...(isMobile ? {} : { position: 'sticky', top: headerH, alignSelf: 'start' }) }}>

          {/* Vocab panel */}
          <div className="ks-card" style={{ padding: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: addedWords.length ? 8 : 0 }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Vocab</span>
              <button className="ks-btn-mini" onClick={handleAddToVocab}>+ Add</button>
            </div>
            {addedWords.length === 0 && (
              <div style={{ fontSize: 11, color: 'var(--text-3)', fontStyle: 'italic', marginTop: 4 }}>
                Select a word in lyrics, then + Add
              </div>
            )}
            {addedWords.map((w, i) => (
              <div key={w.id || i} style={{
                display: 'flex', gap: 6, alignItems: 'flex-start', paddingTop: 8,
                borderTop: i > 0 ? '1px solid var(--border)' : 'none', marginTop: i > 0 ? 8 : 0,
              }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 5, flexWrap: 'wrap' }}>
                    <span className="ks-kr" style={{ fontSize: 13, fontWeight: 700 }}>{w.hangul}</span>
                    {w.part_of_speech && (
                      <span style={{ fontSize: 10, color: 'var(--text-3)', fontStyle: 'italic' }}>{w.part_of_speech}</span>
                    )}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-2)', marginTop: 1 }}>{w.meaning}</div>
                  {w.formality && (
                    <div style={{ fontSize: 10, color: 'var(--text-3)', marginTop: 1 }}>{w.formality}</div>
                  )}
                  {w.notes && (
                    <div style={{ fontSize: 10, color: 'var(--text-3)', marginTop: 2,
                      overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical' }}>{w.notes}</div>
                  )}
                </div>
                <button
                  className="ks-btn-icon"
                  onClick={() => handleEditWord(w)}
                  title="Edit word"
                  style={{ flexShrink: 0, marginTop: 1, fontSize: 12 }}>✎</button>
              </div>
            ))}
            <button
              className="ks-btn-ghost"
              onClick={handleExtract}
              disabled={extractLoading}
              title={!apiKey ? 'Add an AI key in Settings to use this feature' : 'Extract vocabulary from lyrics using AI'}
              style={{ width: '100%', marginTop: 10, fontSize: 12, justifyContent: 'center' }}
            >{extractLoading ? 'Extracting…' : 'Extract vocab'}</button>
            {extractError && (
              <div style={{ color: 'var(--red)', fontSize: 11, marginTop: 6 }}>{extractError}</div>
            )}
          </div>

          {/* Progress panel */}
          {lyricLineCount > 0 && (
            <div className="ks-card" style={{ padding: '10px 14px' }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8 }}>Progress</div>
              <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                <button className="ks-btn-icon" disabled={progressLine < 0} onClick={goPrevLyric}>←</button>
                <input type="number" className="ks-input"
                  style={{ width: 46, textAlign: 'center', padding: '3px 4px', fontSize: 14, fontWeight: 700 }}
                  value={progressLine >= 0 ? progressDisplay : ''} placeholder="—"
                  onChange={e => {
                    const n = parseInt(e.target.value);
                    if (isNaN(n) || n < 1) { setProgressLine(-1); return; }
                    setProgressLine(lyricNumToIndex(Math.min(n, lyricLineCount)));
                  }} />
                <span style={{ fontSize: 12, color: 'var(--text-3)', whiteSpace: 'nowrap' }}>/ {lyricLineCount}</span>
                <button className="ks-btn-icon" disabled={progressDisplay >= lyricLineCount} onClick={goNextLyric}>→</button>
              </div>
            </div>
          )}

          {isMobile && (
            <div className="ks-card" style={{ padding: 14 }}>
              <input className="ks-input" style={{ fontSize: 13 }} value={tagsStr} onChange={e => { setIsDirty(true); setTagsStr(e.target.value); }} placeholder="Tags (comma-separated)" />
            </div>
          )}
        </div>
      </div>

      {/* Add / Edit word modal */}
      {addVocabOpen && (
        <div className="ks-modal-bg" onClick={e => { if (e.target === e.currentTarget) { setAddVocabOpen(false); setEditingWord(null); } }}>
          <div className="ks-modal">
            <WordForm
              existing={editingWord}
              prefillHangul={editingWord ? undefined : prefillHangul}
              onSave={handleSaveWord}
              onCancel={() => { setAddVocabOpen(false); setEditingWord(null); }}
            />
          </div>
        </div>
      )}

      {/* Extract vocab modal */}
      {extractOpen && (
        <div className="ks-modal-bg" onClick={e => { if (e.target === e.currentTarget) setExtractOpen(false); }}>
          <div className="ks-modal" style={{ padding: 20, maxWidth: 480 }}>
            <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 12 }}>Extracted vocab</div>
            {extractCandidates.length === 0 ? (
              <div style={{ color: 'var(--text-3)', fontSize: 13, marginBottom: 16 }}>No new vocabulary found.</div>
            ) : (
              <>
                <div style={{ fontSize: 12, color: 'var(--text-3)', marginBottom: 8 }}>
                  {extractCandidates.length} candidates · {extractSelected.size} selected
                </div>
                <div style={{ maxHeight: 360, overflowY: 'auto', marginBottom: 14, borderTop: '1px solid var(--border)' }}>
                  {extractCandidates.map((c, i) => (
                    <label key={i} style={{ display: 'flex', gap: 10, padding: '9px 0', borderBottom: '1px solid var(--border)', cursor: 'pointer', alignItems: 'center' }}>
                      <input
                        type="checkbox"
                        checked={extractSelected.has(i)}
                        onChange={() => setExtractSelected(prev => {
                          const next = new Set(prev);
                          next.has(i) ? next.delete(i) : next.add(i);
                          return next;
                        })}
                      />
                      <div style={{ minWidth: 0 }}>
                        <span className="ks-kr" style={{ fontWeight: 700, fontSize: 14 }}>{c.hangul}</span>
                        <span style={{ color: 'var(--text-2)', fontSize: 13, marginLeft: 8 }}>{c.meaning}</span>
                        {c.part_of_speech && (
                          <span style={{ color: 'var(--text-3)', fontSize: 11, marginLeft: 6, fontStyle: 'italic' }}>{c.part_of_speech}</span>
                        )}
                      </div>
                    </label>
                  ))}
                </div>
              </>
            )}
            <div style={{ display: 'flex', gap: 8 }}>
              {extractCandidates.length > 0 && (
                <button className="ks-btn" onClick={handleAddExtracted} disabled={extractSelected.size === 0}>
                  Add {extractSelected.size || ''} word{extractSelected.size === 1 ? '' : 's'}
                </button>
              )}
              <button className="ks-btn-ghost" onClick={() => setExtractOpen(false)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
