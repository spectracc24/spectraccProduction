'use client';
import { useEffect, useRef, type ReactNode } from 'react';
import { Icon } from './Icon';
// Dialog with the same markup/classes as the old SCC.modal: Esc closes, Tab stays inside, focus returns to the opener.
export function Modal({ onClose, cls = '', labelledBy = 'mTitle', children }: { onClose: () => void; cls?: string; labelledBy?: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    document.body.classList.add('noscroll'); setTimeout(() => box.current?.focus(), 0);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); onClose(); return; }
      if (e.key !== 'Tab' || !box.current) return;
      const f = Array.from(box.current.querySelectorAll<HTMLElement>('a[href],button:not([disabled]),input,select,textarea,[tabindex]:not([tabindex="-1"])')).filter(x => x.offsetParent !== null);
      if (!f.length) { e.preventDefault(); box.current.focus(); return; }
      const a = f[0], z = f[f.length - 1], cur = document.activeElement;
      if (e.shiftKey && (cur === a || cur === box.current)) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && cur === z) { e.preventDefault(); a.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('keydown', onKey); document.body.classList.remove('noscroll'); try { opener?.focus(); } catch { } };
  }, [onClose]);
  return (<div className="modal in">
    <div className="m-back" onClick={onClose} />
    <div className={`m-box${cls ? ' ' + cls : ''}`} role="dialog" aria-modal="true" aria-labelledby={labelledBy} tabIndex={-1} ref={box}>
      <button className="icon-btn m-close" type="button" aria-label="Close" onClick={onClose}><Icon n="close" /></button>
      <div className="m-body">{children}</div></div></div>);
}
