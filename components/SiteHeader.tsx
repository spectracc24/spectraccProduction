'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Logo } from './Logo';
import { Icon } from './Icon';
import type { PageStatus } from '@/lib/db';

type N = { href: string; label: string; page?: string; path: string; hash?: string };
type Item = { label: string; href: string; match: string[]; page?: string; subs?: N[] };
const NAV: Item[] = [
  { label: 'Home', href: '/', match: ['/'] },
  { label: 'About Us', href: '/about', match: ['/about', '/team'], subs: [{ href: '/about', path: '/about', label: 'Main' }, { href: '/about#team-section', path: '/about', hash: '#team-section', label: 'Our Team', page: 'team' }] },
  { label: 'Showcase', href: '/case-studies', match: ['/case-studies', '/projects'], subs: [{ href: '/case-studies', path: '/case-studies', label: 'Case Studies', page: 'case-studies' }, { href: '/projects', path: '/projects', label: 'Projects', page: 'projects' }] },
  { label: 'Publications', href: '/publications', match: ['/publications'], page: 'publications' },
  { label: 'Course', href: '/courses', match: ['/courses'], page: 'courses' },
  { label: 'Contact', href: '/contact', match: ['/contact', '/find-us'], subs: [{ href: '/contact', path: '/contact', label: 'Contact us' }, { href: '/contact#find-us', path: '/contact', hash: '#find-us', label: 'Find us' }] }
];

export function SiteHeader({ status }: { status: Record<string, PageStatus> }) {
  const path = usePathname(), [open, setOpen] = useState(false), [dark, setDark] = useState(false), [hash, setHash] = useState('');
  useEffect(() => { setOpen(false); setHash(location.hash); }, [path]);
  useEffect(() => {
    const sync = () => setHash(location.hash), click = () => setTimeout(sync, 60);
    window.addEventListener('hashchange', sync); window.addEventListener('popstate', sync); document.addEventListener('click', click, true);
    return () => { window.removeEventListener('hashchange', sync); window.removeEventListener('popstate', sync); document.removeEventListener('click', click, true); };
  }, []);
  useEffect(() => { const t = document.documentElement.getAttribute('data-theme'); setDark(t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches); }, []);
  const toggle = () => { const n = dark ? 'light' : 'dark'; document.documentElement.setAttribute('data-theme', n); try { localStorage.setItem('scc-theme', n); } catch { } setDark(!dark); window.dispatchEvent(new Event('scc-theme')); };
  const st = (p?: string): PageStatus => (p && status[p]) || 'live';
  const cur = (m: string[]) => m.some(x => (x === '/' ? path === '/' : path === x || path.startsWith(x + '/')));
  const subCur = (s: N, all: N[]) => path === s.path && (s.hash ? hash === s.hash : !all.some(o => o.hash && o.hash === hash));
  const soon = (p?: string) => st(p) === 'soon' ? <span className="soon-b sm">Soon</span> : null;
  return (
    <header className="hdr"><div className="wrap hdr-in">
      <Logo />
      <button className="icon-btn menu-btn" aria-expanded={open} aria-controls="navPanel" aria-label="Open menu" onClick={() => setOpen(!open)}><Icon n="menu" /></button>
      <nav className={`nav-panel${open ? ' open' : ''}`} id="navPanel" aria-label="Main"><ul className="nav">
        {NAV.map(n => {
          if (n.subs) {
            const visible = n.subs.filter(s => st(s.page) !== 'hidden');
            if (!visible.length) return null;
            const first = visible[0];
            return (<li key={n.label} className="has-sub"><Link href={first.href} scroll={!first.hash ? undefined : false} aria-current={cur(n.match) ? 'page' : undefined}>{n.label}</Link>
              <ul className="sub">{visible.map(s => <li key={s.href}><Link href={s.href} scroll={s.hash ? false : undefined} aria-current={subCur(s, n.subs!) ? 'page' : undefined}>{s.label}{soon(s.page)}</Link></li>)}</ul></li>);
          }
          if (st(n.page) === 'hidden') return null;
          return <li key={n.label}><Link href={n.href} aria-current={cur(n.match) ? 'page' : undefined}>{n.label}{soon(n.page)}</Link></li>;
        })}
      </ul></nav>
      <button className="icon-btn" aria-label="Switch between light and dark theme" onClick={toggle}><Icon n={dark ? 'sun' : 'moon'} /></button>
    </div></header>
  );
}
