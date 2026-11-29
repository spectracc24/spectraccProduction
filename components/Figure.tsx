'use client';
import { useEffect, useRef, useState } from 'react';
import { drawThumb, makeLC, paintLC } from '@/lib/figures';
import type { Feature } from '@/lib/types';

// Generated, illustrative figure. Drawn only when scrolled into view (same behaviour as the old site).
export function Figure({ feature, full = false, caption }: { feature: Feature; full?: boolean; caption?: string | null }) {
  const host = useRef<HTMLDivElement>(null), thumb = useRef<HTMLCanvasElement>(null);
  const before = useRef<HTMLCanvasElement>(null), after = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false), [pos, setPos] = useState(50), [shares, setShares] = useState<[number, number]>([0, 0]);
  const kind = feature.kind || 'grid', seed = +(feature.seed ?? 3) || 3, labels = feature.labels || ['2015', '2025'];

  useEffect(() => {
    const el = host.current; if (!el) return;
    const go = () => setReady(true);
    if (!('IntersectionObserver' in window)) { go(); return; }
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); go(); } }, { rootMargin: '200px' });
    io.observe(el); return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!ready) return;
    if (kind === 'compare') {
      if (!before.current || !after.current) return;
      const a = makeLC(560, 360, seed, 15), b = makeLC(560, 360, seed, 25);
      paintLC(before.current, a); paintLC(after.current, b);
      setShares([Math.round(a.share(0) * 100), Math.round(b.share(0) * 100)]);
    } else if (thumb.current) drawThumb(thumb.current, kind, seed);
  }, [ready, kind, seed]);

  const cap = caption || (kind === 'compare' ? 'Drag the slider to compare periods. Generated illustrative data.' : 'Illustrative figure built from generated data.');
  return (
    <div ref={host} className={`fig-host${ready ? '' : ' is-loading'}`}>
      {ready && kind === 'compare' && (<>
        <div className="cmp" style={{ ['--p' as string]: pos + '%' }}>
          <canvas className="before" ref={before} aria-hidden="true" /><canvas className="after" ref={after} aria-hidden="true" />
          <span className="yr l">{labels[0]}</span><span className="yr r">{labels[1]}</span><div className="hd" />
          <input type="range" min={2} max={98} value={pos} onChange={e => setPos(+e.target.value)} aria-label={`Compare ${labels[0]} with ${labels[1]}`} />
        </div>
        {full && (<>
          <div className="legend"><span><i style={{ background: '#367A55' }} />Forest</span><span><i style={{ background: '#A9C6B2' }} />Regrowth</span><span><i style={{ background: '#D9CBA0' }} />Cleared</span><span><i style={{ background: '#9CC3D5' }} />Water</span></div>
          <div className="stats" style={{ marginTop: 12 }}><div className="stat"><b>{shares[0]}%</b><span>Forest share, {labels[0]}</span></div><div className="stat"><b>{shares[1]}%</b><span>Forest share, {labels[1]}</span></div></div>
          <p className="fig-cap">{cap}</p></>)}
      </>)}
      {ready && kind !== 'compare' && (<>
        <canvas ref={thumb} className="thumb" width={full ? 560 : 400} height={full ? 360 : 250} role="img" aria-label="Illustrative figure built from generated data" />
        {full && <p className="fig-cap">{cap}</p>}</>)}
    </div>
  );
}
