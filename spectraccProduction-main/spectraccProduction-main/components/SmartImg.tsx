'use client';
import { useState } from 'react';
import { Mark } from './Logo';
// Image wrapper: shows the logo mark if the image fails to load (same fallback as the old SCC.hydrate).
export function SmartImg({ src, alt, fit = 'cover' }: { src: string; alt: string; fit?: string }) {
  const [st, setSt] = useState<'load' | 'ok' | 'bad'>('load');
  if (st === 'bad') return <div className="imgw is-bad"><Mark /></div>;
  // eslint-disable-next-line @next/next/no-img-element
  return <div className={`imgw${st === 'load' ? ' is-loading' : ''}`}><img src={src} alt={alt} loading="lazy" decoding="async" style={{ objectFit: fit as 'cover' }} onLoad={() => setSt('ok')} onError={() => setSt('bad')} /></div>;
}
