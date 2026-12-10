import React, { useMemo, useState } from 'react';
import { useDialogFocus } from '../../hooks/useDialogFocus';
import { alignTranslation } from './alignTranslation';
import { useAISettings } from '../../hooks/useAISettings';
import { useLanguage } from '../../contexts/LanguageContext';
import { checkLyricTranslations } from '../../lib/ai';

// "Paste translation": copy a translation from a lyrics site as one block, Nexo puts one line under
// each Korean lyric line (alignTranslation.js lines the paste up with the whole song, English lines included). Section headers, blank lines and Korean lines (when a whole column was copied) are skipped.
const HANGUL = /[가-힣]/;
// A section header is a bracketed line ("[Chorus]", "(Verse 1)") or a bare section word, optionally numbered and ending in ":".
const SECTION = '(?:intro|verse|pre-?chorus|chorus|hook|bridge|outro|refrain|post-?chorus|rap|interlude|drop|break)';
const HEADER = new RegExp(`^(?:\\[[^\\]]*\\]|\\(\\s*${SECTION}[^)]*\\)|${SECTION}(?:\\s*\\d+)?\\s*:?)$`, 'i');

// Lines without Hangul (English lines in K-pop) are already understandable: they get no translation.
export const needsTranslation = (line) => !line.isSection && HANGUL.test(line.korean || '');

export function splitTranslation(text) {
  return text.split('\n')
    .map(l => l.replace(/ /g, ' ').trim())
    .filter(l => l && !HEADER.test(l) && !HANGUL.test(l));
}

// review: open with the song's saved translations to check them (a paste then replaces them).
export default function PasteTranslationDialog({ lines, onApply, onClose, review = false, title = '', artist = '' }) {
  const { apiKey, provider } = useAISettings();
  const { language } = useLanguage();
  const ref = useDialogFocus();
  const lyric = useMemo(() => lines.map((l, i) => ({ ...l, i })).filter(needsTranslation), [lines]);
  const sung = useMemo(() => lines.map((l, i) => ({ text: l.korean || '', korean: needsTranslation(l), i })).filter(l => !lines[l.i].isSection && l.text.trim()), [lines]);
  const englishLines = sung.length - lyric.length;
  const [text, setText] = useState('');
  const [edited, setEdited] = useState({}); // line index → text changed in the preview
  const pasted = useMemo(() => splitTranslation(text), [text]);
  const match = useMemo(() => {
    const texts = alignTranslation(sung, pasted), byLine = {};
    sung.forEach((l, k) => { if (l.korean && texts[k]) byLine[l.i] = texts[k]; });
    return byLine;
  }, [sung, pasted]);
  const base = (l) => (text ? match[l.i] : review ? l.english?.trim() : '') || '';
  const aligned = lyric.map(l => edited[l.i] ?? base(l));
  const found = lyric.filter(l => match[l.i]).length;

  // AI check: lines whose translation looks wrong get a reason and a suggested fix.
  const [check, setCheck] = useState({ busy: false, error: '', flags: null }); // flags: line index → { problem, fix }
  const runCheck = async () => {
    setCheck({ busy: true, error: '', flags: null });
    try {
      const problems = await checkLyricTranslations(provider, apiKey, language, lyric.map((l, k) => [l.korean, aligned[k]]), { title, artist });
      setCheck({ busy: false, error: '', flags: Object.fromEntries(problems.map(f => [lyric[f.index].i, f])) });
    } catch (e) {
      setCheck({ busy: false, error: e.message || 'The AI check failed. Try again.', flags: null });
    }
  };
  const flags = check.flags || {};
  const open = Object.keys(flags).filter(i => (edited[i] ?? '') !== flags[i].fix);
  const useFix = (i) => setEdited(x => ({ ...x, [i]: flags[i].fix }));
  const useAllFixes = () => setEdited(x => ({ ...x, ...Object.fromEntries(open.map(i => [i, flags[i].fix])) }));

  return (
    <div className="ks-modal-bg ks-wf-backdrop" onClick={e => { if (e.target === e.currentTarget) onClose(); }} onKeyDown={e => { if (e.key === 'Escape' && !e.nativeEvent.isComposing) onClose(); }}>
      <div ref={ref} tabIndex={-1} className="ks-wf-modal ks-pt" role="dialog" aria-modal="true" aria-labelledby="ks-pt-title">
        <div className="ks-as-head">
          <h2 id="ks-pt-title">{review ? 'Check translations' : 'Paste a translation'}</h2>
          <button className="ks-btn-icon" onClick={onClose} aria-label="Close">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12" /></svg>
          </button>
        </div>
        <div className="ks-pt-body">
          <div className="ks-pt-col">
            <label htmlFor="ks-pt-text" className="ks-td-lbl">{review ? 'To replace them, paste the whole translation from a site here' : 'Copy the whole translation from the site and paste it here'}</label>
            <textarea id="ks-pt-text" className="ks-textarea ks-pt-text" autoFocus={!review} value={text} onChange={e => { setText(e.target.value); setEdited({}); setCheck({ busy: false, error: '', flags: null }); }}
              placeholder={'Arirang, arirang, arariyo\nCrossing over Arirang pass\n…'} />
            <p className={`ks-pt-count${text && found < lyric.length ? ' warn' : ''}`} role="status">
              {!text && review ? `${lyric.filter(l => l.english?.trim()).length} of ${lyric.length} Korean lines have a translation. Check them with AI, or edit any line on the right.`
                : !text ? `${lyric.length} Korean lines need a translation. Paste the whole song's translation${englishLines ? ', English lines too: they help line it up' : ''}. Headers like [Chorus] are skipped.`
                : found === lyric.length ? `All ${lyric.length} Korean lines got a translation. Check the lines on the right.`
                : `${found} of ${lyric.length} Korean lines got a translation; ${lyric.length - found} stay empty. Check the lines on the right.`}
            </p>
          </div>
          <ol className="ks-pt-preview" aria-label="Preview">
            {lyric.map((l, k) => (
              <li key={l.id} className={open.includes(String(l.i)) ? 'flag' : ''}>
                <span className="ks-kr ks-pt-ko">{l.korean}</span>
                <input className="ks-input" value={aligned[k]} onChange={e => setEdited(x => ({ ...x, [l.i]: e.target.value }))} aria-label={`Translation of line ${k + 1}`} />
                {open.includes(String(l.i)) && (
                  <span className="ks-pt-fix">
                    <span><b>{flags[l.i].problem || 'Looks wrong'}.</b> Suggested: {flags[l.i].fix}</span>
                    <button className="ks-btn-ghost" onClick={() => useFix(l.i)}>Use</button>
                  </span>
                )}
              </li>
            ))}
          </ol>
        </div>
        <div className="ks-pt-foot">
          <span className="ks-pt-ai" role="status">
            <button className="ks-btn-ghost" onClick={runCheck} disabled={!apiKey || check.busy || !aligned.some(Boolean)}
              title={apiKey ? 'AI reads every line with its translation and flags the ones that do not match' : 'Add an AI key in Settings to use this'}>
              {check.busy ? 'Checking…' : 'Check with AI'}
            </button>
            {check.error ? <span className="ks-pt-aimsg err">{check.error}</span>
              : check.flags && !open.length ? <span className="ks-pt-aimsg">{Object.keys(flags).length ? 'All suggestions used.' : 'AI found no problems.'}</span>
              : check.flags ? <>
                  <span className="ks-pt-aimsg">{open.length} {open.length === 1 ? 'line looks' : 'lines look'} wrong, marked on the right.</span>
                  <button className="ks-btn-ghost" onClick={useAllFixes}>Use all suggestions</button>
                </>
              : !apiKey ? <span className="ks-pt-aimsg">AI check needs a key in Settings.</span> : null}
          </span>
          <button className="ks-btn-ghost" onClick={onClose}>Cancel</button>
          <button className="ks-btn" disabled={!aligned.some(Boolean)} onClick={() => onApply(Object.fromEntries(lyric.map((l, k) => [l.i, aligned[k]])))}>{review && !text ? 'Save translations' : 'Use this translation'}</button>
        </div>
      </div>
    </div>
  );
}
