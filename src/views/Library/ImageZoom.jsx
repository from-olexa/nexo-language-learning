import React, { useState } from 'react';
import { useDialogFocus } from '../../hooks/useDialogFocus';

// A book picture that opens larger in a popup when clicked.
function ZoomDialog({ src, alt, onClose }) {
  const ref = useDialogFocus();
  return (
    <div className="ks-modal-bg ks-lib-zoom-bg" onClick={e => { if (e.target === e.currentTarget) onClose(); }}
      onKeyDown={e => { if (e.key === 'Escape') onClose(); }}>
      <div ref={ref} tabIndex={-1} className="ks-lib-zoom" role="dialog" aria-modal="true" aria-label={alt || 'Picture'}>
        <img src={src} alt={alt} />
        <button className="ks-btn-icon ks-lib-zoom-close" onClick={onClose} aria-label="Close">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12" /></svg>
        </button>
      </div>
    </div>
  );
}

export default function ZoomImage({ src, alt = '', className = '' }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={`ks-lib-zoomable ${className}`} onClick={() => setOpen(true)} aria-label={`Enlarge ${alt || 'picture'}`} title="Click to enlarge">
        <img src={src} alt={alt} />
      </button>
      {open && <ZoomDialog src={src} alt={alt} onClose={() => setOpen(false)} />}
    </>
  );
}
