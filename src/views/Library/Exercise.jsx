import React, { useMemo, useRef, useState } from 'react';
import { speak, stopSpeech } from '../../lib/audio';
import { exerciseItems, checkAnswer } from '../../lib/bookAnswers';
import KoreanKeyboard, { KeyboardToggle } from '../../components/KoreanKeyboard';
import ZoomImage from './ImageZoom';
import { lexiconFor, wordsIn, grammarFor, filledItems } from '../../lib/bookHints';
import { translateSentences } from '../../lib/ai';
import { useAISettings } from '../../hooks/useAISettings';
import { useLanguage } from '../../contexts/LanguageContext';

const Bulb = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1 2V17h5.2v-1.2c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z" /></svg>
);

const MARK = { right: '✓', spacing: '≈', wrong: '✗' };
const HINT = { spacing: 'Right words, check the spaces', wrong: 'Not quite' };

// Listening scripts mark speakers as "여:" / "남:"; the voice should not read those labels.
const spoken = (script) => script.replace(/(^|\s)(여|남):\s*/g, ' ').trim();

const Chevron = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
);

// A pick-one blank: a button that opens a short list. Choosing only fills the blank; it is checked
// with Enter or "Check exercise", like typed blanks.
function Pick({ part, value, onChange, onCheck, status }) {
  const [open, setOpen] = useState(false);
  const listRef = useRef(null);
  const focusOption = (i) => listRef.current?.querySelectorAll('[role="option"]')[i]?.focus();
  const choose = (o) => { onChange(o); setOpen(false); };
  const openList = () => { setOpen(true); requestAnimationFrame(() => focusOption(Math.max(0, part.options.indexOf(value)))); };

  return (
    <span className="ks-lib-pickwrap" onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}>
      <button type="button" className={`ks-lib-pick ks-kr${value ? '' : ' empty'}`} aria-haspopup="listbox" aria-expanded={open}
        aria-label={value ? `Answer: ${value}` : 'Choose an answer'}
        onClick={() => (open ? setOpen(false) : openList())}
        onKeyDown={e => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); openList(); }
          else if (e.key === 'Enter' && value && !open && status === undefined) { e.preventDefault(); onCheck(value); }
        }}>
        <span>{value || 'choose'}</span><Chevron />
      </button>
      {open && (
        <span ref={listRef} className="ks-lib-picklist" role="listbox"
          onKeyDown={e => {
            const items = [...listRef.current.querySelectorAll('[role="option"]')];
            const at = items.indexOf(document.activeElement);
            if (e.key === 'ArrowDown') { e.preventDefault(); focusOption(Math.min(items.length - 1, at + 1)); }
            else if (e.key === 'ArrowUp') { e.preventDefault(); focusOption(Math.max(0, at - 1)); }
            else if (e.key === 'Escape') { e.preventDefault(); setOpen(false); e.currentTarget.previousSibling?.focus(); }
          }}>
          {part.options.map(o => (
            <button type="button" key={o} role="option" aria-selected={o === value} className={`ks-kr${o === value ? ' on' : ''}`}
              onClick={() => { choose(o); listRef.current?.previousSibling?.focus(); }}>{o}</button>
          ))}
        </span>
      )}
    </span>
  );
}

// An answer shown with "show answer". Clicking it hides it again.
const ShownAnswer = ({ children, onHide }) => (
  <button type="button" className="ks-lib-answer ks-kr" onClick={onHide} title="Hide the answer" aria-label={`Answer: ${children}. Hide`}>{children}</button>
);

function Blank({ part, value, status, onChange, onCheck, onFocus, reveal }) {
  const feedback = (status === 'wrong' || status === 'spacing') && (
    <span className="ks-lib-hint">{HINT[status]} · <button type="button" onClick={reveal}>show answer</button></span>
  );
  if (part.kind === 'pick') {
    return (
      <span className={`ks-lib-blank ${status || ''}`}>
        <Pick part={part} value={value} status={status} onChange={onChange} onCheck={onCheck} />
        {status && <span className="ks-lib-mark" aria-hidden="true">{MARK[status]}</span>}
        {feedback}
      </span>
    );
  }
  // Hangul syllables are about two "ch" wide.
  const width = Math.max(4, ...part.answers.map(a => [...a].reduce((n, ch) => n + (/[가-힣ㄱ-ㅣ]/.test(ch) ? 1.8 : 1), 0))) + 2;
  return (
    <span className={`ks-lib-blank ${status || ''}`}>
      <input
        className="ks-lib-input ks-kr" style={{ width: `${width}ch` }} value={value || ''}
        onChange={e => onChange(e.target.value)} onFocus={onFocus}
        onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) onCheck(value || ''); }}
        aria-label="Your answer" autoComplete="off" spellCheck={false}
      />
      {status && <span className="ks-lib-mark" aria-hidden="true">{MARK[status]}</span>}
      {feedback}
    </span>
  );
}

// lead: content shown above the items in place of the book's passage (the unit's reading text with translations).
export default function Exercise({ ex, book, saved, onSave, onReset, lead }) {
  const { apiKey, provider } = useAISettings();
  const { language } = useLanguage();
  const [shown, setShown] = useState({}); // revealed answers; one goes away once the blank is answered right, or on click
  const hide = (key) => setShown(s => ({ ...s, [key]: false }));
  const [scriptOpen, setScriptOpen] = useState({});
  const [keyboard, setKeyboard] = useState(false);
  const [focusKey, setFocusKey] = useState(null); // the typed blank the on-screen keyboard writes into
  // Answers live in local state (typing must not wait for IndexedDB); every change is also saved.
  // The ref holds the latest state so quick successive edits never build on a stale copy.
  // stats: per blank, how many times it was checked and how many of those were wrong (kept on Reset).
  const [state, setState] = useState(() => ({ answers: saved?.answers || {}, results: saved?.results || {}, stats: saved?.stats || {} }));
  const latest = useRef(state);
  const { answers, results } = state;
  const items = useMemo(() => exerciseItems(ex), [ex]);
  // Hints: the book's words in each item (answers filled in) and the exercise's grammar point.
  const sentences = useMemo(() => filledItems(ex), [ex]);
  const hintWords = useMemo(() => (book ? sentences.map(t => wordsIn(t, lexiconFor(book))) : []), [book, sentences]);
  const grammar = useMemo(() => (book ? grammarFor(ex, book) : null), [ex, book]);
  const [hintOpen, setHintOpen] = useState({});
  const toggleHint = (i) => setHintOpen(h => ({ ...h, [i]: !h[i] }));
  // Translations of the items, once the exercise is checked: from the book file, else from AI (saved with the answers).
  // A listening item is translated by its script (the item text is only "Dialogue → picture 5").
  // trFor keeps the texts a saved translation was made from; an older save of a listening exercise was made
  // from the item texts, so it is dropped and translated again.
  const trSources = useMemo(() => items.map((it, i) => it.script || sentences[i]), [items, sentences]);
  const [translations, setTranslations] = useState(() => {
    if (!saved?.translations) return null;
    const fresh = saved.trFor ? saved.trFor.join('\n') === trSources.join('\n') : !items.some(it => it.script);
    return fresh ? saved.translations : null;
  });
  const [trShown, setTrShown] = useState(false);
  const [tr, setTr] = useState({ busy: false, error: '' });
  const fromBook = (ex.items || []).map(it => it.en || '');

  const parts = useMemo(() => {
    const map = {};
    items.forEach((it, i) => it.cells.forEach((cell, c) => cell.forEach((p, j) => { if (typeof p !== 'string') map[`${i}-${c}-${j}`] = p; })));
    return map;
  }, [items]);
  const blanks = Object.keys(parts);
  const typedBlanks = blanks.filter(k => parts[k].kind === 'type');
  const choiceKeys = (ex.choices || []).map((_, q) => `c${q}`);
  const allKeys = [...blanks, ...choiceKeys];
  const total = allKeys.length;
  const right = allKeys.filter(k => results[k] === 'right').length;

  // Applies a batch of changes { key: [value, status] } (status undefined = not checked yet), then saves.
  // A check (status given for a key whose result was not set) is counted in stats.
  const apply = (changes) => {
    const prev = latest.current;
    const next = { answers: { ...prev.answers }, results: { ...prev.results }, stats: { ...prev.stats } };
    Object.entries(changes).forEach(([key, [value, status]]) => {
      next.answers[key] = value;
      next.results[key] = status;
      if (status && prev.results[key] === undefined) {
        const s = next.stats[key] || { tries: 0, misses: 0 };
        next.stats[key] = { tries: s.tries + 1, misses: s.misses + (status === 'right' ? 0 : 1) };
      }
    });
    latest.current = next;
    setState(next);
    const r = allKeys.filter(k => next.results[k] === 'right').length;
    onSave({ ...next, score: { right: r, total } });
  };
  const reset = () => {
    latest.current = { answers: {}, results: {}, stats: latest.current.stats };
    setState(latest.current); setShown({}); onReset();
  };

  const statusFor = (key, value) => {
    if (key.startsWith('c')) {
      const c = ex.choices[Number(key.slice(1))];
      const picked = [...(value || [])].sort(), want = [...c.answer].sort();
      if (!picked.length) return undefined;
      return picked.length === want.length && want.every((a, i) => a === picked[i]) ? 'right' : 'wrong';
    }
    const part = parts[key];
    if (part.kind === 'pick') return value ? (value === part.answer ? 'right' : 'wrong') : undefined;
    const s = checkAnswer(value, part.answers);
    return s === 'empty' ? undefined : s;
  };
  const check = (key, value) => {
    if (latest.current.results[key] !== undefined) return; // already checked; editing the answer clears it
    apply({ [key]: [value, statusFor(key, value)] });
  };
  // "Check exercise": every answered blank that has not been checked since it was last changed.
  const checkAll = () => {
    const { answers: a, results: r } = latest.current;
    const changes = {};
    allKeys.forEach(k => {
      const v = a[k];
      if (r[k] === undefined && v && (!Array.isArray(v) || v.length)) changes[k] = [v, statusFor(k, v)];
    });
    if (Object.keys(changes).length) apply(changes);
  };
  const togglePick = (q, c, idx) => {
    const key = `c${q}`, cur = latest.current.answers[key] || [];
    apply({ [key]: [c.multi ? (cur.includes(idx) ? cur.filter(x => x !== idx) : [...cur, idx]) : [idx], undefined] });
  };
  const showTranslations = async () => {
    if (trShown) { setTrShown(false); return; }
    if (translations || fromBook.every(Boolean)) { setTrShown(true); return; }
    if (!apiKey) { setTr({ busy: false, error: 'Translations of exercises come from AI: add a key in Settings.' }); return; }
    setTr({ busy: true, error: '' });
    try {
      const en = await translateSentences(provider, apiKey, language, trSources);
      setTranslations(en); setTrShown(true); setTr({ busy: false, error: '' });
      onSave({ translations: en, trFor: trSources });
    } catch (e) {
      setTr({ busy: false, error: e.message || 'Translation failed. Try again.' });
    }
  };
  const translationOf = (i) => fromBook[i] || translations?.[i] || '';
  const unchecked = allKeys.some(k => results[k] === undefined && answers[k] && (!Array.isArray(answers[k]) || answers[k].length));

  const renderCell = (cell, i, c) => cell.map((p, j) => {
    if (typeof p === 'string') return <span key={j} className="ks-kr">{p}</span>;
    const key = `${i}-${c}-${j}`;
    return (
      <React.Fragment key={j}>
        <Blank part={p} value={answers[key]} status={results[key]}
          onChange={v => apply({ [key]: [v, undefined] })} onCheck={v => check(key, v)}
          onFocus={() => setFocusKey(key)}
          reveal={() => setShown(s => ({ ...s, [key]: true }))} />
        {shown[key] && results[key] !== 'right' && <ShownAnswer onHide={() => hide(key)}>{p.kind === 'pick' ? p.answer : p.answers[0]}</ShownAnswer>}
      </React.Fragment>
    );
  });

  const done = total > 0 && right === total;
  const allChecked = total > 0 && allKeys.every(k => results[k] !== undefined);
  const anyHint = Object.values(hintOpen).some(Boolean);
  const HintButton = ({ i }) => (hintWords[i]?.length || grammar) ? (
    <button type="button" className={`ks-lib-hintbtn${hintOpen[i] ? ' on' : ''}`} onClick={() => toggleHint(i)} aria-expanded={!!hintOpen[i]} aria-label={`Hint for item ${i + 1}`}>
      <Bulb /> Hint
    </button>
  ) : null;
  const HintRow = ({ i }) => (hintOpen[i] ? (
    <div className="ks-lib-hint">
      {hintWords[i].length ? hintWords[i].map(w => <span key={w.ko} className="ks-lib-hintword"><span className="ks-kr">{w.ko}</span> {w.en}</span>)
        : <span className="ks-lib-muted">No words from the book's lists here; use the grammar above.</span>}
    </div>
  ) : null);
  const TrRow = ({ i }) => (trShown && translationOf(i) ? <div className="ks-lib-itemtr">{translationOf(i)}</div> : null);
  const kbKey = typedBlanks.includes(focusKey) ? focusKey : typedBlanks[0];

  return (
    <section className={`ks-card ks-lib-section ks-lib-ex${done ? ' done' : ''}`}>
      <div className="ks-lib-ex-head">
        <div>
          <div className="ks-lib-unit-n">{ex.book === 'AI' ? `Unit ${ex.unit} · ${ex.section} · written by AI` : `${ex.book === 'SB' ? "Student's book" : 'Workbook'} p.${ex.page} · ${ex.section}`}</div>
          <h3 className="ks-kr">{ex.title}</h3>
          <div className="ks-lib-muted">{ex.titleEn}</div>
        </div>
        <div className="ks-lib-score">
          {typedBlanks.length > 0 && <KeyboardToggle open={keyboard} onToggle={() => setKeyboard(k => !k)} />}
          <span><b>{right}</b>/{total}</span>
          {Object.keys(answers).length > 0 && <button className="ks-btn-ghost" onClick={reset}>Reset</button>}
        </div>
      </div>

      {ex.script && (
        <div className="ks-lib-listen">
          <button className="ks-btn-ghost" onClick={() => speak(spoken(ex.script), 0.85)}>▶ Play dialogue</button>
          <button className="ks-btn-ghost" onClick={stopSpeech}>Stop</button>
          <button className="ks-btn-ghost" onClick={() => setScriptOpen(s => ({ ...s, all: !s.all }))}>{scriptOpen.all ? 'Hide script' : 'Show script'}</button>
          {scriptOpen.all && <p className="ks-kr ks-lib-script">{ex.script}</p>}
        </div>
      )}
      {lead || (ex.passage && (
        <div className="ks-lib-reading ks-kr ks-lib-box">
          {ex.passage.map(p => (typeof p === 'string' ? p : p.ko)).map(p => <p key={p}>{p}</p>)}
        </div>
      ))}
      {ex.picture && <ZoomImage className="ks-lib-picture" src={ex.picture} alt="Exercise picture from the book" />}
      {ex.pictures && (
        <div className="ks-lib-pictures">
          {ex.pictures.map(p => <figure key={p.label}><ZoomImage src={p.src} alt={`Picture ${p.label}`} /><figcaption>{p.label}</figcaption></figure>)}
        </div>
      )}
      {ex.example && (
        <div className="ks-lib-example">
          {ex.example.img && <ZoomImage src={ex.example.img} alt="Example picture" />}
          <div><span className="ks-lib-tag">보기</span> <span className="ks-kr">{ex.example.text}</span></div>
        </div>
      )}

      {anyHint && grammar && (
        <div className="ks-lib-hintgram"><Bulb /> <span>Grammar: <b className="ks-kr">{grammar.pattern}</b>{grammar.meaning ? ` — ${grammar.meaning}` : ''}</span></div>
      )}

      {ex.table ? (
        <div className="ks-lib-tablewrap">
          <table className="ks-lib-table ks-lib-extable">
            <thead><tr>{ex.table.map(h => <th key={h}>{h}</th>)}</tr></thead>
            <tbody>
              {items.map((it, i) => (
                <React.Fragment key={i}>
                  <tr>{it.cells.map((cell, c) => <td key={c}>{renderCell(cell, i, c)}{c === it.cells.length - 1 && <HintButton i={i} />}</td>)}</tr>
                  {(hintOpen[i] || (trShown && translationOf(i))) && <tr className="ks-lib-extra"><td colSpan={it.cells.length}><HintRow i={i} /><TrRow i={i} /></td></tr>}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <ol className="ks-lib-items">
          {items.map((it, i) => (
            <li key={i}>
              {it.img && <ZoomImage className="ks-lib-itemimg" src={it.img} alt={`Picture for item ${i + 1}`} />}
              <div className="ks-lib-itemtext">
                {renderCell(it.cells[0], i, 0)}
                <HintButton i={i} />
                {it.script && (
                  <span className="ks-lib-itemtools">
                    <button className="ks-btn-icon" onClick={() => speak(spoken(it.script), 0.85)} aria-label="Play dialogue" title="Play dialogue">▶</button>
                    <button type="button" className="ks-lib-linkbtn" onClick={() => setScriptOpen(s => ({ ...s, [i]: !s[i] }))}>{scriptOpen[i] ? 'hide script' : 'script'}</button>
                    {scriptOpen[i] && <span className="ks-kr ks-lib-script">{it.script}</span>}
                  </span>
                )}
                <HintRow i={i} />
                <TrRow i={i} />
              </div>
            </li>
          ))}
        </ol>
      )}

      {ex.choices?.map((c, q) => {
        const key = `c${q}`, picked = answers[key] || [];
        return (
          <div key={q} className={`ks-lib-choice ${results[key] || ''}`}>
            <div className="ks-kr"><b>{c.q}</b>{c.multi && <span className="ks-lib-muted"> (choose all that apply)</span>}</div>
            <div className="ks-lib-options">
              {c.options.map((o, idx) => (
                <button key={o} className={`ks-lib-option${picked.includes(idx) ? ' on' : ''}`} onClick={() => togglePick(q, c, idx)} aria-pressed={picked.includes(idx)}>
                  <span>{'①②③④⑤'[idx]}</span> <span className="ks-kr">{o}</span>
                </button>
              ))}
              {results[key] && <span className="ks-lib-mark">{MARK[results[key]]} {results[key] === 'wrong' && <button type="button" className="ks-lib-linkbtn" onClick={() => setShown(s => ({ ...s, [key]: true }))}>show answer</button>}</span>}
              {shown[key] && results[key] !== 'right' && <ShownAnswer onHide={() => hide(key)}>{c.answer.map(a => '①②③④⑤'[a]).join(', ')}</ShownAnswer>}
            </div>
          </div>
        );
      })}

      {keyboard && kbKey && (
        <div className="ks-lib-kb">
          <KoreanKeyboard value={answers[kbKey] || ''} onChange={v => apply({ [kbKey]: [v, undefined] })}
            onEnter={() => check(kbKey, latest.current.answers[kbKey] || '')} enterLabel="Check" />
        </div>
      )}

      {total > 0 && (
        <div className="ks-lib-ex-foot">
          <span className="ks-lib-muted ks-lib-small">
            {tr.error || (done ? 'All correct.' : allChecked ? 'Checked. See the translations, or fix the marked answers.' : 'Press Enter to check one answer, or check them all at once.')}
          </span>
          {allChecked && (ex.items || []).length > 0 && (
            <button className="ks-btn-ghost" onClick={showTranslations} disabled={tr.busy} aria-pressed={trShown}>
              {tr.busy ? 'Translating…' : trShown ? 'Hide translations' : 'Show translations'}
            </button>
          )}
          <button className="ks-btn" disabled={!unchecked} onClick={checkAll}>Check exercise</button>
        </div>
      )}
    </section>
  );
}
