'use client';
import { useEffect, useRef, type ReactNode } from 'react';
import { Icon } from './Icon';
// Dialog with the same markup/classes as the old SCC.modal: Esc closes, Tab stays inside, focus returns to the opener.
export function Modal({ onClose, cls = '', labelledBy = 'mTitle', children }: { onClose: () => void; cls?: string; labelledBy?: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const scrollY = window.scrollY;
    const body = document.body;
    const previousBodyStyle = {
      position: body.style.position,
      top: body.style.top,
      left: body.style.left,
      right: body.style.right,
      width: body.style.width,
      overflow: body.style.overflow,
    };

    // Lock the background without changing the document's visible scroll position.
    body.classList.add('noscroll');
    body.style.position = 'fixed';
    body.style.top = `-${scrollY}px`;
    body.style.left = '0';
    body.style.right = '0';
    body.style.width = '100%';
    body.style.overflow = 'hidden';

    const focusTimer = window.setTimeout(() => box.current?.focus(), 0);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); onClose(); return; }
      if (e.key !== 'Tab' || !box.current) return;
      const f = Array.from(box.current.querySelectorAll<HTMLElement>('a[href],button:not([disabled]),input,select,textarea,[tabindex]:not([tabindex="-1"])')).filter(x => x.offsetParent !== null);
      if (!f.length) { e.preventDefault(); box.current.focus(); return; }
      const a = f[0], z = f[f.length - 1], cur = document.activeElement;
      if (e.shiftKey && (cur === a || cur === box.current)) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && cur === z) { e.preventDefault(); a.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('keydown', onKey);
      body.classList.remove('noscroll');
      body.style.position = previousBodyStyle.position;
      body.style.top = previousBodyStyle.top;
      body.style.left = previousBodyStyle.left;
      body.style.right = previousBodyStyle.right;
      body.style.width = previousBodyStyle.width;
      body.style.overflow = previousBodyStyle.overflow;

      // Override the site's smooth-scroll rule for this exact restoration.
      const previousScrollBehavior = document.documentElement.style.scrollBehavior;
      document.documentElement.style.scrollBehavior = 'auto';
      window.scrollTo(0, scrollY);
      document.documentElement.style.scrollBehavior = previousScrollBehavior;
      try { opener?.focus({ preventScroll: true }); } catch { /* opener may have been removed */ }
    };
  }, [onClose]);
  return (<div className="modal in">
    <div className="m-back" onClick={onClose} />
    <div className={`m-box${cls ? ' ' + cls : ''}`} role="dialog" aria-modal="true" aria-labelledby={labelledBy} tabIndex={-1} ref={box}>
      <button className="icon-btn m-close" type="button" aria-label="Close" onClick={onClose}><Icon n="close" /></button>
      <div className="m-body">{children}</div></div></div>);
}
