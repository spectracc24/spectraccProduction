'use client';
import { useEffect, useRef, useState } from 'react';
import { Mark } from './Logo';
// Image wrapper: a soft placeholder while the picture loads, the logo mark if it cannot load (same as the old SCC.hydrate).
// IMPORTANT: a picture that already finished loading before React attached its onLoad handler (fast connection, cached image,
// slow device) never fires onLoad again, so we also check img.complete after mount. Without this check such images stayed
// as an empty grey box forever.
export function SmartImg({ src, alt, fit = 'cover' }: { src: string; alt: string; fit?: string }) {
  const [st, setSt] = useState<'load' | 'ok' | 'bad'>('load'), ref = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const im = ref.current; if (!im) return;
    if (im.complete) setSt(im.naturalWidth > 0 ? 'ok' : 'bad');
  }, [src]);
  if (st === 'bad') return <div className="imgw is-bad"><Mark /></div>;
  // eslint-disable-next-line @next/next/no-img-element
  return <div className={`imgw${st === 'load' ? ' is-loading' : ''}`}><img ref={ref} src={src} alt={alt} loading="lazy" decoding="async" style={{ objectFit: fit as 'cover' }} onLoad={() => setSt('ok')} onError={() => setSt('bad')} /></div>;
}
