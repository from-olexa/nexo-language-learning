import React from 'react';
import WordForm from './WordForm';
import { useDialogFocus } from '../../hooks/useDialogFocus';
import '../../styles/ds-words-form.css';

const delIcon = <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-2 14a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2L5 6"/></svg>;

// Dialog shell for the word form: dimmed, blurred page behind; click outside or Escape closes.
function Shell({ onClose, children, narrow }) {
  const ref = useDialogFocus();
  return (
    <div className="ks-modal-bg ks-wf-backdrop" onClick={(ev) => ev.target === ev.currentTarget && onClose()} onKeyDown={(e) => e.key === 'Escape' && !e.nativeEvent.isComposing && onClose()}>
      <div ref={ref} tabIndex={-1} className={`ks-wf-modal${narrow ? ' narrow' : ''}`} role="dialog" aria-modal="true">{children}</div>
    </div>
  );
}

// Add-word dialog. "Save and add another" keeps it open with an empty form.
export function AddWordModal({ topLevel, prefillHangul, onSave, onClose }) {
  return (
    <Shell onClose={onClose}>
      <WordForm entries={topLevel} prefillHangul={prefillHangul} onSave={(word, children, opts) => onSave(word, children, opts)} onCancel={onClose} />
    </Shell>
  );
}

// Edit-word dialog; "Delete" (shown when onAskDelete is given) hands the word to the delete confirmation.
export function EditWordModal({ editing, topLevel, onSave, onAskDelete, onClose }) {
  return (
    <Shell onClose={onClose}>
      <WordForm
        existing={editing} entries={topLevel} onSave={onSave} onCancel={onClose}
        headerExtra={onAskDelete && <button type="button" className="ks-wf-delete" onClick={() => onAskDelete(editing.word)}>{delIcon} Delete</button>}
      />
    </Shell>
  );
}

export function DeleteWordModal({ word, childCount, onConfirm, onClose }) {
  return (
    <Shell onClose={onClose} narrow>
      <div className="ks-wf-confirm">
        <div className="ks-wf-label">Delete this word?</div>
        <div className="ks-kr ks-wf-confirm-word">{word.hangul}</div>
        <div className="ks-wf-confirm-meaning">{word.meaning}</div>
        <div className="ks-wf-hint">
          {childCount ? `${childCount} attached ${childCount === 1 ? 'phrase or sentence' : 'phrases and sentences'} will also be deleted.` : 'This cannot be undone.'}
        </div>
        <div className="ks-wf-foot-actions">
          <button className="ks-btn-ghost" onClick={onClose}>Cancel</button>
          <button className="ks-btn ks-wf-danger" onClick={onConfirm}>Delete</button>
        </div>
      </div>
    </Shell>
  );
}
