'use client';
import { useEffect, useState } from 'react';
// First-load screen. Same markup and timing logic as the old site: it stays at least 700 ms (counted from the start of the
// navigation, not from hydration), waits for fonts and the window load (never more than a few seconds), then fades out.
const MIN_MS = 700, FADE_MS = 420;
const LABELS: Record<string, string> = { '/': 'home', '/about': 'about us', '/team': 'our team', '/case-studies': 'case studies', '/projects': 'projects', '/publications': 'publications', '/courses': 'course library', '/contact': 'contact', '/find-us': 'contact' };
export function Boot() {
  const [out, setOut] = useState(false), [gone, setGone] = useState(false), [fill, setFill] = useState<number | null>(null), [txt, setTxt] = useState('Loading…');
  useEffect(() => {
    const rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const label = LABELS[location.pathname] || (location.pathname.split('/')[1] || 'page').replace(/-/g, ' ');
    setFill(30); setTxt('Preparing the page…');
    const timers: ReturnType<typeof setTimeout>[] = [];
    timers.push(setTimeout(() => { setFill(55); setTxt(`Loading ${label}…`); }, 140));
    const fonts = document.fonts && document.fonts.ready ? Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 3500))]) : Promise.resolve();
    const loaded = document.readyState === 'complete' ? Promise.resolve() : Promise.race([new Promise<void>(r => window.addEventListener('load', () => r(), { once: true })), new Promise(r => setTimeout(r, 5000))]);
    Promise.all([fonts, loaded]).then(() => {
      setFill(85); setTxt('Almost ready…');
      const wait = Math.max(0, MIN_MS - performance.now());
      timers.push(setTimeout(() => {
        setFill(100); setTxt('Ready'); setOut(true);
        timers.push(setTimeout(() => { setGone(true); document.documentElement.classList.remove('booting'); }, rm ? 0 : FADE_MS));
      }, wait));
    });
    return () => timers.forEach(clearTimeout);
  }, []);
  if (gone) return null;
  return (
    <div id="boot" className={out ? 'out' : ''} role="status" aria-live="polite" aria-label="Loading Spectra CC">
      <div className="boot-in">
        <svg className="boot-mk" viewBox="-210 -210 420 420" fill="none" strokeWidth={32} strokeLinecap="round" aria-hidden="true">
          <path className="r1" d="M-90.5 -165.9A189 189 0 1 0 163.8 -94.2" stroke="#fff"><animateTransform attributeName="transform" type="rotate" from="0 0 0" to="360 0 0" dur="6s" repeatCount="indefinite" /></path>
          <path className="r2" d="M67.5 -112.3A131 131 0 1 0 112.8 66.7" stroke="#2DB1B7"><animateTransform attributeName="transform" type="rotate" from="360 0 0" to="0 0 0" dur="4.2s" repeatCount="indefinite" /></path>
          <path className="r3" d="M71 0A71 71 0 1 0 0 71" stroke="#A9C6B2"><animateTransform attributeName="transform" type="rotate" from="0 0 0" to="360 0 0" dur="3s" repeatCount="indefinite" /></path>
          <circle r="19" fill="#fff" stroke="none" />
        </svg>
        <p className="boot-t">Spectra CC</p>
        <p className="boot-s">{txt}</p>
        <div className="boot-bar" aria-hidden="true"><i style={fill === null ? undefined : { width: fill + '%' }} /></div>
      </div>
    </div>
  );
}
