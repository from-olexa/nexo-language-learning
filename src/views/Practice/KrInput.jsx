import React, { useState } from 'react';
import KoreanKeyboard, { KeyboardToggle } from '../../components/KoreanKeyboard';

// Answer field for typing Korean in practice: the text box, the "한" toggle and the on-screen keyboard.
// The keyboard stays open between questions once the learner has opened it. It has no Enter key:
// each session shows its own Check button right under the field.
let keyboardOpen = false;

export default function KrInput({ value, onChange, onEnter, inputRef, disabled, placeholder = '…', className = '', ariaLabel = 'Your answer' }) {
  const [open, setOpen] = useState(keyboardOpen);
  const toggle = () => { keyboardOpen = !open; setOpen(keyboardOpen); };
  return (
    <div className={`ks-pr-krin ${className}`}>
      <div className="ks-pr-krin-row">
        <input ref={inputRef} className="ks-input ks-kr-input" lang="ko" value={value} disabled={disabled} placeholder={placeholder} aria-label={ariaLabel}
          onChange={e => onChange(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) onEnter?.(); }}
          autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck="false" />
        <KeyboardToggle open={open} onToggle={toggle} />
      </div>
      {open && !disabled && <KoreanKeyboard value={value} onChange={onChange} />}
    </div>
  );
}
