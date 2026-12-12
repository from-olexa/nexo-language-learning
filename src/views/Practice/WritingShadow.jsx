import React, { useRef, useState, useEffect } from 'react';
import SessionTop from './SessionTop';
import KoreanKeyboard, { KeyboardToggle } from '../../components/KoreanKeyboard';
import { speak, isSpeechAvailable } from '../../lib/audio';
import { normalizeKorean } from '../../lib/speech';
import '../../styles/ds-shadow.css';

// Writing shadowing: copy a word again and again in a row, like lines in a school notebook.
// The first copies are made with the word in sight; the last ones from memory.
const REPS = 5;
const FROM_MEMORY = 2; // the last two copies hide the word

// words: the cards picked on the setup screen; onChoose goes back there to pick others.
export default function WritingShadow({ words, onExit, onChoose }) {
  const [idx, setIdx] = useState(0);
  const [copies, setCopies] = useState([]); // what was written for the current word
  const [typed, setTyped] = useState('');
  const [wrong, setWrong] = useState(false);
  const [peek, setPeek] = useState(false);
  const [kbOpen, setKbOpen] = useState(true);
  const inputRef = useRef(null);
  const tts = isSpeechAvailable();

  const word = words[idx];
  const rep = copies.length; // 0-based number of the copy being written
  const lineDone = rep >= REPS;
  const hidden = !lineDone && rep >= REPS - FROM_MEMORY && !peek;

  useEffect(() => { if (word && tts) speak(word.hangul); }, [idx]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { inputRef.current?.focus(); }, [idx, rep]);

  if (!words.length) {
    return (
      <>
        <SessionTop title="Writing shadowing" onExit={onExit} />
        <div className="ks-card ks-empty" style={{ padding: '60px 20px' }}>No words to write yet. Add some words first.</div>
      </>
    );
  }

  if (idx >= words.length) {
    return (
      <>
        <SessionTop title="Writing shadowing" onExit={onExit} done={words.length} total={words.length} />
        <div className="ks-card ks-ws-done">
          <h2>{words.length} {words.length === 1 ? 'word' : 'words'} written {REPS} times each.</h2>
          <p>Writing a word by hand, again and again, helps its spelling stick.</p>
          <div className="ks-ws-done-row">
            <button className="ks-btn-ghost" onClick={onChoose}>Choose other words</button>
            <button className="ks-btn-ghost" onClick={() => { setIdx(0); setCopies([]); }}>Write them again</button>
            <button className="ks-btn" onClick={onExit}>Back to Practice</button>
          </div>
        </div>
      </>
    );
  }

  const check = () => {
    if (lineDone) return next();
    if (!typed.trim()) return;
    if (normalizeKorean(typed) === normalizeKorean(word.hangul)) {
      setCopies(c => [...c, typed.trim()]);
      setTyped(''); setWrong(false); setPeek(false);
    } else {
      setWrong(true);
    }
  };
  const next = () => { setIdx(i => i + 1); setCopies([]); setTyped(''); setWrong(false); setPeek(false); };

  const onKeyDown = (e) => {
    // Enter while a Korean syllable is still being put together only finishes the syllable
    if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); check(); }
  };

  return (
    <>
      <SessionTop title="Writing shadowing" onExit={onExit} done={idx} total={words.length} right={<button className="ks-btn-ghost" onClick={onChoose}>Change words</button>} />
      <div className="ks-card ks-ws">
        <div className="ks-ws-model">
          <div className={`ks-kr ks-ws-word${hidden ? ' hidden' : ''}`} aria-live="polite">
            {hidden ? '?' : word.hangul}
          </div>
          <div className="ks-ws-meaning">{word.meaning}</div>
          <div className="ks-ws-tools">
            {tts && <button className="ks-btn-ghost" onClick={() => speak(word.hangul)}>Listen</button>}
            {hidden && <button className="ks-btn-ghost" onClick={() => setPeek(true)}>Peek</button>}
          </div>
        </div>

        {/* The notebook line: one cell per copy */}
        <ol className="ks-ws-line" aria-label={`Copies: ${rep} of ${REPS}`}>
          {Array.from({ length: REPS }, (_, i) => (
            <li key={i} className={i < rep ? 'done' : i === rep ? 'cur' : i >= REPS - FROM_MEMORY ? 'memory' : ''}>
              {/* From memory, the copies already written hide too (a tick instead), so nothing can be copied off them */}
              {i < rep ? (hidden
                ? <svg className="ks-ws-tick" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" role="img" aria-label="written"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
                : <span className="ks-kr">{copies[i]}</span>) :<span className="ks-ws-hint">{i >= REPS - FROM_MEMORY ? 'from memory' : i + 1}</span>}
            </li>
          ))}
        </ol>

        {lineDone ? (
          <div className="ks-ws-row">
            <span className="ks-ws-ok">Line done.</span>
            <button className="ks-btn" onClick={next} autoFocus>{idx + 1 < words.length ? 'Next word' : 'Finish'}</button>
          </div>
        ) : (
          <>
            {/* With the on-screen keyboard open (inputMode none), a phone does not raise its own keyboard over it */}
            <div className="ks-ws-row">
              <input ref={inputRef} className={`ks-input ks-kr ks-ws-input${wrong ? ' wrong' : ''}`} value={typed}
                onChange={e => { setTyped(e.target.value); setWrong(false); }} onKeyDown={onKeyDown}
                placeholder={hidden ? 'Write it from memory' : `Copy ${rep + 1} of ${REPS}`}
                aria-label={`Write ${hidden ? 'the word from memory' : word.hangul}, copy ${rep + 1} of ${REPS}`}
                autoComplete="off" autoCorrect="off" spellCheck={false} lang="ko"
                inputMode={kbOpen ? 'none' : 'text'} />
              <KeyboardToggle open={kbOpen} onToggle={() => setKbOpen(o => !o)} />
              <button className="ks-btn" onClick={check} disabled={!typed.trim()}>Write</button>
            </div>
            {wrong && <div className="ks-ws-err" role="alert">Not quite. Check the letters{hidden ? ', or peek at the word' : ''}.</div>}
            {kbOpen && <KoreanKeyboard value={typed} onChange={v => { setTyped(v); setWrong(false); }} inputRef={inputRef} className="ks-ws-kb" />}
          </>
        )}
      </div>
    </>
  );
}
