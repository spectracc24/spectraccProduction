'use client';
import { useEffect, useState } from 'react';
// Loading screen: same markup and classes as the old site. Shown briefly, then fades out.
const BOOT_MIN_MS = 700;
export function Boot() {
  const [out, setOut] = useState(false), [gone, setGone] = useState(false), [fill, setFill] = useState(18);
  useEffect(() => {
    const rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setFill(100);
    const t1 = setTimeout(() => setOut(true), BOOT_MIN_MS);
    const t2 = setTimeout(() => { setGone(true); document.documentElement.classList.remove('booting'); }, BOOT_MIN_MS + (rm ? 0 : 420));
    return () => { clearTimeout(t1); clearTimeout(t2); };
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
        <p className="boot-s">{fill === 100 ? 'Ready' : 'Loading…'}</p>
        <div className="boot-bar" aria-hidden="true"><i style={{ width: fill + '%' }} /></div>
      </div>
    </div>
  );
}
