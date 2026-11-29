// Port of assets/js/lib/figures.js (generated, illustrative figures). Pure canvas drawing; no data from the server.
function mulberry32(a: number) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function makeNoise(seed: number) {
  const r = mulberry32(seed), S = 64, g = new Float32Array(S * S);
  for (let i = 0; i < g.length; i++) g[i] = r();
  const sm = (t: number) => t * t * (3 - 2 * t);
  return (x: number, y: number) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const a = g[((yi & 63) * S) + (xi & 63)], b = g[((yi & 63) * S) + ((xi + 1) & 63)], c = g[(((yi + 1) & 63) * S) + (xi & 63)], d = g[(((yi + 1) & 63) * S) + ((xi + 1) & 63)];
    const u = sm(xf), v = sm(yf);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
}
const PAL = [[54, 122, 85], [169, 198, 178], [217, 203, 160], [156, 195, 213]];
export type LC = { map: Uint8Array; w: number; h: number; share: (c: number) => number };
export function makeLC(w: number, h: number, seed: number, yr: number): LC {
  const r = mulberry32(seed), r2 = mulberry32(seed + 99), nz = makeNoise(seed + 5), n = 26, S: { x: number; y: number; c: number }[] = [];
  for (let i = 0; i < n; i++) {
    const x = r() * w, y = r() * h, c = r(), base = c < .52 ? 0 : (c < .72 ? 1 : 2), q = r2();
    const c25 = base === 0 ? (q < .17 ? 2 : (q < .27 ? 1 : 0)) : (base === 1 ? (q < .25 ? 2 : 1) : 2);
    S.push({ x, y, c: yr === 25 ? c25 : base });
  }
  const map = new Uint8Array(w * h);
  for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) {
    const j = (nz(xx / 26, yy / 26) - .5) * w * .07; let best = 1e9, bc = 0;
    for (let k = 0; k < n; k++) { const s = S[k], dx = xx - s.x, dy = yy - s.y, d = Math.sqrt(dx * dx + dy * dy) + ((k % 2) ? j : -j); if (d < best) { best = d; bc = s.c; } }
    const ry = h * .55 + h * .12 * Math.sin(xx / (w * .15) + seed) + (nz(xx / 30, 7) - .5) * 14;
    if (Math.abs(yy - ry) < h * .011) bc = 3;
    map[yy * w + xx] = bc;
  }
  return { map, w, h, share: c => { let k = 0; for (let i = 0; i < map.length; i++) if (map[i] === c) k++; return k / map.length; } };
}
export function paintLC(cv: HTMLCanvasElement, L: LC) {
  const ctx = cv.getContext('2d')!; cv.width = L.w; cv.height = L.h;
  const id = ctx.createImageData(L.w, L.h), d = id.data;
  for (let i = 0; i < L.map.length; i++) { const p = PAL[L.map[i]]; d[i * 4] = p[0]; d[i * 4 + 1] = p[1]; d[i * 4 + 2] = p[2]; d[i * 4 + 3] = 255; }
  ctx.putImageData(id, 0, 0);
}
const RAMP: [number, number[]][] = [[0, [220, 234, 240]], [.3, [169, 198, 178]], [.6, [22, 140, 145]], [1, [23, 50, 77]]];
function ramp(v: number) {
  for (let i = 1; i < RAMP.length; i++) if (v <= RAMP[i][0]) { const a = RAMP[i - 1], b = RAMP[i], t = (v - a[0]) / (b[0] - a[0]); return [a[1][0] + (b[1][0] - a[1][0]) * t, a[1][1] + (b[1][1] - a[1][1]) * t, a[1][2] + (b[1][2] - a[1][2]) * t]; }
  return RAMP[RAMP.length - 1][1];
}
function fillCarbon(cv: HTMLCanvasElement, seed: number) {
  const w = cv.width, h = cv.height, ctx = cv.getContext('2d')!, id = ctx.createImageData(w, h), d = id.data, r = mulberry32(seed), C: number[][] = [], nz = makeNoise(seed + 3);
  for (let i = 0; i < 9; i++) C.push([r() * w, r() * h, Math.min(w, h) * (.12 + r() * .16), .5 + r() * .5]);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let v = 0; for (const c of C) { const dx = x - c[0], dy = y - c[1]; v += c[3] * Math.exp(-(dx * dx + dy * dy) / (2 * c[2] * c[2])); }
    v = Math.max(0, Math.min(1, v * .9 + (nz(x / 16, y / 16) - .5) * .12));
    const p = ramp(v), o = (y * w + x) * 4; d[o] = p[0]; d[o + 1] = p[1]; d[o + 2] = p[2]; d[o + 3] = 235;
  }
  ctx.putImageData(id, 0, 0);
}
function gridOver(ctx: CanvasRenderingContext2D, w: number, h: number, a: number, step: number) {
  ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,' + a + ')'; ctx.lineWidth = 1; ctx.beginPath();
  for (let x = step; x < w; x += step) { ctx.moveTo(x, 0); ctx.lineTo(x, h); }
  for (let y = step; y < h; y += step) { ctx.moveTo(0, y); ctx.lineTo(w, y); }
  ctx.stroke(); ctx.restore();
}
function gridFig(cv: HTMLCanvasElement, seed: number) {
  const w = cv.width, h = cv.height, ctx = cv.getContext('2d')!, r = mulberry32(seed);
  ctx.fillStyle = '#DCEAF0'; ctx.fillRect(0, 0, w, h); ctx.strokeStyle = '#B7CBD6'; ctx.lineWidth = 1; ctx.beginPath();
  for (let x = w / 10; x < w; x += w / 10) { ctx.moveTo(x, 0); ctx.lineTo(x, h); }
  for (let y = h / 7; y < h; y += h / 7) { ctx.moveTo(0, y); ctx.lineTo(w, y); }
  ctx.stroke();
  const pts: number[][] = []; for (let i = 0; i < 5; i++) pts.push([w * (.12 + i * .18 + r() * .06), h * (.18 + r() * .64)]);
  ctx.setLineDash([7, 6]); ctx.strokeStyle = '#17324D'; ctx.lineWidth = 2; ctx.beginPath();
  pts.forEach((p, i) => { i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); }); ctx.stroke(); ctx.setLineDash([]);
  ctx.strokeStyle = '#168C91'; ctx.lineWidth = 2.5; ctx.fillStyle = '#17324D'; ctx.font = '500 ' + Math.round(w / 46) + 'px Inter, sans-serif';
  pts.forEach(p => { ctx.beginPath(); ctx.moveTo(p[0] - 9, p[1]); ctx.lineTo(p[0] + 9, p[1]); ctx.moveTo(p[0], p[1] - 9); ctx.lineTo(p[0], p[1] + 9); ctx.stroke(); ctx.fillText('00° 00′', p[0] + 12, p[1] - 8); });
}
export function drawThumb(cv: HTMLCanvasElement, kind: string, seed: number) {
  if (kind === 'lc') { paintLC(cv, makeLC(cv.width, cv.height, seed, 25)); gridOver(cv.getContext('2d')!, cv.width, cv.height, .2, Math.round(cv.width / 10)); }
  else if (kind === 'carbon') { fillCarbon(cv, seed); gridOver(cv.getContext('2d')!, cv.width, cv.height, .22, Math.round(cv.width / 10)); }
  else gridFig(cv, seed);
}
