import { useEffect, useRef } from 'react';

const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

// For dialogs and full-screen sessions: moves focus inside on open, keeps Tab inside,
// and gives focus back to the element that opened it on close. Attach the returned ref to the dialog.
// focusContainer: focus the dialog itself, not its first button (sessions use Space and digit keys,
// which would otherwise press the focused button).
export function useDialogFocus({ focusContainer = false } = {}) {
  const ref = useRef(null);
  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    const opener = document.activeElement;
    const items = () => [...node.querySelectorAll(FOCUSABLE)].filter(el => el.offsetParent !== null);
    if (!node.contains(document.activeElement)) (focusContainer ? node : node.querySelector('[autofocus]') || items()[0] || node).focus({ preventScroll: true });
    const onKey = (e) => {
      if (e.key !== 'Tab') return;
      const list = items();
      if (!list.length) return;
      const first = list[0], last = list[list.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    node.addEventListener('keydown', onKey);
    return () => {
      node.removeEventListener('keydown', onKey);
      if (opener && document.contains(opener)) opener.focus({ preventScroll: true });
    };
  }, []);
  return ref;
}
