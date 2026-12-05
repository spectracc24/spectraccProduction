import Link from 'next/link';
export function Mark() {
  return (<svg viewBox="-210 -210 420 420" className="mk" aria-hidden="true" fill="none" strokeWidth={32} strokeLinecap="round">
    <path d="M-90.5 -165.9A189 189 0 1 0 163.8 -94.2" style={{ stroke: 'var(--lg-o)' }} />
    <path d="M67.5 -112.3A131 131 0 1 0 112.8 66.7" style={{ stroke: 'var(--lg-m)' }} />
    <path d="M71 0A71 71 0 1 0 0 71" style={{ stroke: 'var(--lg-i)' }} />
    <circle r="19" stroke="none" style={{ fill: 'var(--lg-d)' }} />
  </svg>);
}
export function Logo({ rev = false }: { rev?: boolean }) {
  return (<Link className={`logo${rev ? ' rev' : ''}`} href="/" aria-label="Spectra CC, home"><Mark /><span className="wm"><b>Spectra CC</b><i>Citra Cendekia</i></span></Link>);
}
