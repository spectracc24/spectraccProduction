'use client';
import { useEffect, useRef, type ReactNode } from 'react';
import { Icon } from './Icon';

// Accessible dialog that preserves the page's exact scroll position while open.
export function Modal({ onClose, cls = '', labelledBy = 'mTitle', children }: { onClose: () => void; cls?: string; labelledBy?: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const scrollY = window.scrollY;
    const body = document.body;
    const previous = {
      position: body.style.position,
      top: body.style.top,
      left: body.style.left,
      right: body.style.right,
      width: body.style.width,
      overflow: body.style.overflow,
    };

    // Lock the document without resetting its scroll position.
    body.style.position = 'fixed';
    body.style.top = `-${scrollY}px`;
    body.style.left = '0';
    body.style.right = '0';
    body.style.width = '100%';
    body.style.overflow = 'hidden';

    box.current?.focus({ preventScroll: true });

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCloseRef.current();
        return;
      }
      if (e.key !== 'Tab' || !box.current) return;
      const focusable = Array.from(
        box.current.querySelectorAll<HTMLElement>('a[href],button:not([disabled]),input,select,textarea,[tabindex]:not([tabindex="-1"])')
      ).filter(x => x.offsetParent !== null);
      if (!focusable.length) { e.preventDefault(); box.current.focus(); return; }
      const first = focusable[0], last = focusable[focusable.length - 1], current = document.activeElement;
      if (e.shiftKey && (current === first || current === box.current)) {
        e.preventDefault(); last.focus();
      } else if (!e.shiftKey && current === last) {
        e.preventDefault(); first.focus();
      }
    };

    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      Object.assign(body.style, previous);
      window.scrollTo(0, scrollY);
      opener?.focus({ preventScroll: true });
    };
  }, []);

  return (
    <div className="modal in">
      <div className="m-back" onClick={() => onCloseRef.current()} />
      <div className={`m-box${cls ? ` ${cls}` : ''}`} role="dialog" aria-modal="true" aria-labelledby={labelledBy} tabIndex={-1} ref={box}>
        <button className="icon-btn m-close" type="button" aria-label="Close" onClick={() => onCloseRef.current()}><Icon n="close" /></button>
        <div className="m-body">{children}</div>
      </div>
    </div>
  );
}
