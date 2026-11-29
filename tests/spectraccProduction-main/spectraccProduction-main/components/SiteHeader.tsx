'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Logo } from './Logo';
import { Icon } from './Icon';
import type { PageStatus } from '@/lib/db';

type N = { href: string; label: string; page?: string };
const sub = (label: string, href: string, subs: N[], match: string[], page?: string) => ({ label, href, subs, match, page });
const NAV: ({ label: string; href: string; match: string[]; page?: string; subs?: N[] })[] = [
  { label: 'Home', href: '/', match: ['/'] },
  sub('About Us', '/about', [{ href: '/about', label: 'Main' }, { href: '/team', label: 'Our Team', page: 'team' }], ['/about', '/team']),
  sub('Showcase', '/case-studies', [{ href: '/case-studies', label: 'Case Studies', page: 'case-studies' }, { href: '/projects', label: 'Projects', page: 'projects' }], ['/case-studies', '/projects']),
  { label: 'Publications', href: '/publications', match: ['/publications'], page: 'publications' },
  { label: 'Course', href: '/courses', match: ['/courses'], page: 'courses' },
  sub('Contact', '/contact', [{ href: '/contact', label: 'Contact us' }, { href: '/find-us', label: 'Find us' }], ['/contact', '/find-us'])
];

export function SiteHeader({ status }: { status: Record<string, PageStatus> }) {
  const path = usePathname(), [open, setOpen] = useState(false), [dark, setDark] = useState(false);
  useEffect(() => { setOpen(false); }, [path]);
  useEffect(() => { const t = document.documentElement.getAttribute('data-theme'); setDark(t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches); }, []);
  const toggle = () => { const n = dark ? 'light' : 'dark'; document.documentElement.setAttribute('data-theme', n); try { localStorage.setItem('scc-theme', n); } catch { } setDark(!dark); window.dispatchEvent(new Event('scc-theme')); };
  const st = (p?: string): PageStatus => (p && status[p]) || 'live';
  const cur = (m: string[]) => m.some(x => (x === '/' ? path === '/' : path === x || path.startsWith(x + '/')));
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
            return (<li key={n.label} className="has-sub"><Link href={visible[0].href} aria-current={cur(n.match) ? 'page' : undefined}>{n.label}</Link>
              <ul className="sub">{visible.map(s => <li key={s.href}><Link href={s.href} aria-current={cur([s.href]) ? 'page' : undefined}>{s.label}{soon(s.page)}</Link></li>)}</ul></li>);
          }
          if (st(n.page) === 'hidden') return null;
          return <li key={n.label}><Link href={n.href} aria-current={cur(n.match) ? 'page' : undefined}>{n.label}{soon(n.page)}</Link></li>;
        })}
      </ul></nav>
      <button className="icon-btn" aria-label="Switch between light and dark theme" onClick={toggle}><Icon n={dark ? 'sun' : 'moon'} /></button>
    </div></header>
  );
}
