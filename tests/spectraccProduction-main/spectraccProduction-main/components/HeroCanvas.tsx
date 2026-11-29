'use client';
import { useEffect, useRef } from 'react';
// Port of the home hero: animated contour rings that follow the pointer, with a coordinate readout.
export function HeroCanvas() {
  const cv = useRef<HTMLCanvasElement>(null), out = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const c = cv.current!, o = out.current!, sec = c.closest('.hero') as HTMLElement, ctx = c.getContext('2d')!;
    const rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let W = 1, H = 1, dpr = 1, px = .72, py = .45, cx = .72, cy = .45, raf = 0, visible = true;
    const dm = (v: number, h: string, pad: number) => { const a = Math.abs(v); let d = Math.floor(a), m = Math.round((a - d) * 60); if (m === 60) { m = 0; d++; } return String(d).padStart(pad, '0') + '° ' + String(m).padStart(2, '0') + '′ ' + h; };
    const readout = () => { o.textContent = 'Cursor  ' + dm(py * .6, 'S', 2) + '  ·  ' + dm(109 + px * .8, 'E', 3); };
    const draw = (t: number) => {
      ctx.clearRect(0, 0, W, H); ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(220,234,240,0.06)'; const gs = 64; ctx.beginPath();
      for (let x = gs / 2; x < W; x += gs) { ctx.moveTo(x, 0); ctx.lineTo(x, H); } for (let y = gs / 2; y < H; y += gs) { ctx.moveTo(0, y); ctx.lineTo(W, y); } ctx.stroke();
      const narrow = W < 760, bx = W * (narrow ? .62 : .74), by = H * (narrow ? .7 : .46), ox = (cx - .72) * W, oy = (cy - .45) * H, N = 15, sc = Math.min(W, 900) * (narrow ? .05 : .034);
      for (let k = N; k >= 0; k--) {
        const d = k / N, rx = 26 + k * sc, ry = rx * .62, par = .1 + (1 - d) * .34, x0 = bx + ox * par, y0 = by + oy * par, ph = t * .00035 + k * .55; ctx.beginPath(); const M = 96;
        for (let i = 0; i <= M; i++) { const a = i / M * Math.PI * 2, w = 1 + .075 * Math.sin(3 * a + ph) + .045 * Math.sin(5 * a - ph * 1.3 + k) + .03 * Math.sin(2 * a + k), xx = x0 + Math.cos(a) * rx * w, yy = y0 + Math.sin(a) * ry * w; if (i) ctx.lineTo(xx, yy); else ctx.moveTo(xx, yy); }
        ctx.closePath();
        if (k === 0) { ctx.strokeStyle = 'rgba(235,243,247,.95)'; ctx.lineWidth = 2; } else { ctx.strokeStyle = 'rgba(45,177,183,' + (0.10 + (1 - d) * .55).toFixed(3) + ')'; ctx.lineWidth = 1.2; }
        ctx.stroke();
      }
    };
    const size = () => { const r = sec.getBoundingClientRect(); if (r.width < 2) return; dpr = Math.min(2, window.devicePixelRatio || 1); W = r.width; H = r.height; c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); draw(0); };
    const loop = (t: number) => { if (visible) { cx += (px - cx) * .07; cy += (py - cy) * .07; draw(t); } raf = requestAnimationFrame(loop); };
    const move = (e: PointerEvent) => { const r = sec.getBoundingClientRect(); px = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)); py = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)); readout(); if (rm) { cx = px; cy = py; draw(0); } };
    sec.addEventListener('pointermove', move); window.addEventListener('resize', size);
    const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => { visible = es[0].isIntersecting; }) : null; io?.observe(sec);
    size(); readout(); if (!rm) raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); sec.removeEventListener('pointermove', move); window.removeEventListener('resize', size); io?.disconnect(); };
  }, []);
  return (<><canvas ref={cv} id="heroCanvas" aria-hidden="true" /><div ref={out} className="coord" aria-hidden="true" /></>);
}
