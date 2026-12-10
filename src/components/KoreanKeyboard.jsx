import React, { useState } from 'react';
import { addJamo, removeJamo } from '../lib/hangulCompose';
import '../styles/ds-keyboard.css';

// On-screen Korean keyboard (standard 2-set layout). Letters join into syllables as you tap.
// Controlled: give it the text and a setter; keys never take focus away from the field you are typing in.
const ROWS = [
  ['ㅂ', 'ㅈ', 'ㄷ', 'ㄱ', 'ㅅ', 'ㅛ', 'ㅕ', 'ㅑ', 'ㅐ', 'ㅔ'],
  ['ㅁ', 'ㄴ', 'ㅇ', 'ㄹ', 'ㅎ', 'ㅗ', 'ㅓ', 'ㅏ', 'ㅣ'],
  ['ㅋ', 'ㅌ', 'ㅊ', 'ㅍ', 'ㅠ', 'ㅜ', 'ㅡ'],
];
const SHIFTED = { 'ㅂ': 'ㅃ', 'ㅈ': 'ㅉ', 'ㄷ': 'ㄸ', 'ㄱ': 'ㄲ', 'ㅅ': 'ㅆ', 'ㅐ': 'ㅒ', 'ㅔ': 'ㅖ' };

// inputRef (optional): the field being typed in. With it, letters go in at the caret instead of at the end,
// which matters in a long text; `newline` adds a ↵ key for multi-line fields.
export default function KoreanKeyboard({ value = '', onChange, onEnter, enterLabel = 'Enter', className = '', inputRef, newline = false }) {
  const [shift, setShift] = useState(false);
  const keep = (e) => e.preventDefault(); // tapping a key keeps the caret in the field
  // Applies fn to the text before the caret (or the selection), keeps the rest, and puts the caret after the change.
  const edit = (fn) => {
    const el = inputRef?.current;
    if (!el || typeof el.selectionStart !== 'number') return onChange(fn(value));
    const start = el.selectionStart, end = el.selectionEnd;
    const before = fn(value.slice(0, start), start !== end), after = value.slice(end);
    onChange(before + after);
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(before.length, before.length); });
  };
  const press = (jamo) => { edit(b => addJamo(b, shift ? SHIFTED[jamo] || jamo : jamo)); setShift(false); };

  return (
    <div className={`ks-kb ${className}`} role="group" aria-label="Korean keyboard" onMouseDown={keep}>
      {ROWS.map((row, r) => (
        <div key={r} className="ks-kb-row">
          {r === 2 && <button type="button" className={`ks-kb-key wide${shift ? ' on' : ''}`} onClick={() => setShift(s => !s)} aria-pressed={shift} aria-label="Shift (double consonants)">⇧</button>}
          {row.map(j => {
            const label = shift ? SHIFTED[j] || j : j;
            return <button key={j} type="button" className="ks-kb-key ks-kr" onClick={() => press(j)} aria-label={label}>{label}</button>;
          })}
          {r === 2 && <button type="button" className="ks-kb-key wide" onClick={() => edit((b, selected) => (selected ? b : removeJamo(b)))} aria-label="Delete">⌫</button>}
        </div>
      ))}
      <div className="ks-kb-row">
        <button type="button" className="ks-kb-key space" onClick={() => edit(b => b + ' ')} aria-label="Space">space</button>
        {newline && <button type="button" className="ks-kb-key enter" onClick={() => edit(b => b + '\n')} aria-label="New line">↵</button>}
        {onEnter && <button type="button" className="ks-kb-key enter" onClick={onEnter}>{enterLabel}</button>}
      </div>
    </div>
  );
}

// The small "한" button that shows or hides the keyboard next to a field.
export function KeyboardToggle({ open, onToggle }) {
  return (
    <button type="button" className={`ks-kb-toggle${open ? ' on' : ''}`} onMouseDown={e => e.preventDefault()} onClick={onToggle}
      aria-pressed={open} aria-label={open ? 'Hide Korean keyboard' : 'Show Korean keyboard'} title={open ? 'Hide Korean keyboard' : 'Korean keyboard'}>
      <span className="ks-kr">한</span>
    </button>
  );
}
