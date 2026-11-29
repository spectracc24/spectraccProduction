'use client';
import { useMemo, useState } from 'react';
import { Icon } from './Icon';
import { Mark } from './Logo';
import { SmartImg } from './SmartImg';
import { Modal } from './Modal';
import { BRAND_KEYS } from './sprite';
import { paras } from '@/lib/format';
import type { Member, Discipline, TeamConfig } from '@/lib/types';

const oneLine = (s: string) => s.replace(/\s*\n+\s*/g, ' ');
function wrapLabel(t: string): string[] {
  if (t.length <= 13 || !t.includes(' ')) return [t];
  const m = t.length / 2; let best = -1, d = 1e9;
  for (let k = 0; k < t.length; k++) if (t[k] === ' ' && Math.abs(k - m) < d) { d = Math.abs(k - m); best = k; }
  return [t.slice(0, best), t.slice(best + 1)];
}

function Network({ fields, sel, onPick }: { fields: string[]; sel: string | null; onPick: (f: string) => void }) {
  const cx = 260, cy = 190, rx = 170, ry = 135;
  const nodes = fields.map((f, i) => { const a = (-90 + i * (360 / fields.length)) * Math.PI / 180; return { f, x: cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry, c: Math.cos(a) }; });
  return (<svg className="net" viewBox="-50 0 620 380" role="group" aria-label="Expert network by discipline">
    {nodes.map(n => <line key={n.f} className={`edge${sel === n.f ? ' on' : ''}`} x1={cx} y1={cy} x2={+n.x.toFixed(1)} y2={+n.y.toFixed(1)} />)}
    <circle cx={cx} cy={cy} r={46} fill="#17324D" />
    <svg x={cx - 30} y={cy - 30} width={60} height={60} viewBox="-210 -210 420 420" fill="none" strokeWidth={32} strokeLinecap="round">
      <path d="M-90.5 -165.9A189 189 0 1 0 163.8 -94.2" stroke="#fff" /><path d="M67.5 -112.3A131 131 0 1 0 112.8 66.7" stroke="#2DB1B7" /><path d="M71 0A71 71 0 1 0 0 71" stroke="#A9C6B2" /><circle r={19} stroke="none" fill="#fff" /></svg>
    {nodes.map(n => {
      const anchor = n.c > .3 ? 'start' : (n.c < -.3 ? 'end' : 'middle'), tx = n.x + (n.c > .3 ? 26 : (n.c < -.3 ? -26 : 0)), ln = wrapLabel(n.f), L = ln.length;
      const y0 = Math.abs(n.c) <= .3 ? (n.y < cy ? n.y - 26 - (L - 1) * 15 : n.y + 34) : n.y + 5 - (L - 1) * 7.5;
      return (<g key={n.f} className={`node${sel === n.f ? ' on' : ''}`} tabIndex={0} role="button" aria-pressed={sel === n.f} aria-label={n.f}
        onClick={() => onPick(n.f)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(n.f); } }}>
        <circle cx={+n.x.toFixed(1)} cy={+n.y.toFixed(1)} r={17} />
        <text y={+y0.toFixed(1)} style={{ textAnchor: anchor }}>{ln.map((l, j) => <tspan key={j} x={+tx.toFixed(1)} dy={j ? 15 : undefined}>{l}</tspan>)}</text></g>);
    })}</svg>);
}

function Card({ m, group, fd, onOpen }: { m: Member; group: 'management' | 'experts'; fd: Record<string, string | null>; onOpen: () => void }) {
  const bio = oneLine(m.bio || (group === 'experts' ? fd[m.fields[0]] || '' : ''));
  return (<article className="card member is-click">
    <button type="button" className="it-hit" aria-haspopup="dialog" aria-label={`View profile: ${m.name}`} onClick={onOpen} />
    <div className="ph">{m.photo ? <SmartImg src={m.photo} alt={`Photo of ${m.name}`} /> : <div className="imgw ph-logo"><Mark /></div>}</div>
    <div className="mb"><h3>{m.name}</h3><p className="role">{m.role}</p>
      {m.fields.length > 0 && group === 'experts' && <div className="chips">{m.fields.map(x => <span key={x} className="chip"><Icon n="network" />{x}</span>)}</div>}
      {bio && <p className="bio">{bio}</p>}<span className="it-more">View profile<Icon n="chev" /></span></div></article>);
}

function Profile({ m, group, fd }: { m: Member; group: 'management' | 'experts'; fd: Record<string, string | null> }) {
  const links: { href: string; label: string; icon: string; brand?: boolean; ext?: boolean }[] = [];
  if (m.email) links.push({ href: `mailto:${m.email}`, label: 'Email', icon: 'mail' });
  for (const [k, label, ic] of [['linkedin', 'LinkedIn', 'linkedin'], ['orcid', 'ORCID', 'orcid'], ['scholar', 'Google Scholar', 'googlescholar'], ['researchgate', 'ResearchGate', 'researchgate']] as const) {
    const v = m[k]; if (v) links.push({ href: v, label, icon: BRAND_KEYS.includes(ic) ? ic : 'globe', brand: BRAND_KEYS.includes(ic), ext: true });
  }
  if (m.website) links.push({ href: m.website, label: 'Website', icon: 'globe', ext: true });
  const list = (t: string, a: string[]) => a.length ? <><h4 className="prof-h">{t}</h4><ul className="plist">{a.map((x, i) => <li key={i}>{x}</li>)}</ul></> : null;
  const bio = m.bio ? paras(m.bio) : (group === 'experts' && fd[m.fields[0]] ? [fd[m.fields[0]]!] : []);
  return (<div className="prof">
    <div className="prof-ph">{m.photo ? <SmartImg src={m.photo} alt={`Photo of ${m.name}`} /> : <div className="imgw ph-logo"><Mark /></div>}</div>
    <div className="prof-tx"><h2 id="mTitle">{m.name}</h2><p className="role">{m.role}</p>
      {m.fields.length > 0 && <div className="chips">{m.fields.map(x => <span key={x} className="chip"><Icon n="network" />{x}</span>)}</div>}
      <div className="prof-bio">{bio.map((t, i) => <p key={i}>{t}</p>)}</div>
      {list('Education', m.education)}{list('Experience', m.experience)}
      {m.tags.length > 0 && <><h4 className="prof-h">Expertise</h4><div className="tags">{m.tags.map(t => <span key={t} className="tag">{t}</span>)}</div></>}
      {links.length > 0 && <div className="prof-links">{links.map(l => <a key={l.label} href={l.href} {...(l.ext ? { target: '_blank', rel: 'noopener noreferrer' } : {})}><Icon n={l.icon} brand={l.brand} />{l.label}</a>)}</div>}
    </div></div>);
}

export function TeamSection({ management, experts, disciplines, cfg }: { management: Member[]; experts: Member[]; disciplines: Discipline[]; cfg: TeamConfig }) {
  const [sel, setSel] = useState<string | null>(null), [open, setOpen] = useState<{ m: Member; g: 'management' | 'experts' } | null>(null);
  const fields = useMemo(() => disciplines.map(d => d.name), [disciplines]);
  const fd = useMemo(() => Object.fromEntries(disciplines.map(d => [d.name, d.description])), [disciplines]);
  const shown = experts.filter(e => !sel || e.fields.includes(sel));
  const toggle = (f: string) => setSel(s => (s === f ? null : f));
  const grid = { ['--cols' as string]: cfg.columns, ['--phr' as string]: cfg.photoRatio, ['--bio-lines' as string]: cfg.bioLines };
  const filters = (<div className="filters"><button className="fbtn" type="button" aria-pressed={!sel} onClick={() => setSel(null)}>All disciplines</button>
    {fields.map(f => <button key={f} className="fbtn" type="button" aria-pressed={sel === f} onClick={() => setSel(f)}>{f}</button>)}</div>);
  return (<>
    {!management.length && !experts.length && <p className="muted">Team profiles will be listed here soon.</p>}
    {management.length > 0 && <div className="team-group" id="grp-management"><div className="grp-h"><p className="eyebrow">Leadership</p><h3 className="grp-t">Management</h3><p className="muted">The people who lead Spectra CC and run the organization day to day.</p></div>
      <div className="team" style={grid}>{management.map(m => <Card key={m.slug} m={m} group="management" fd={fd} onOpen={() => setOpen({ m, g: 'management' })} />)}</div></div>}
    {experts.length > 0 && <div className="team-group" id="grp-experts"><div className="grp-h"><p className="eyebrow">Expert network</p><h3 className="grp-t">Associated Experts</h3><p className="muted">We match each collaboration with qualified experts. Select a discipline to see who covers it.</p></div>
      {cfg.showNetwork ? (<div className="net-wrap"><Network fields={fields} sel={sel} onPick={toggle} /><div><h3>Experts, mobilized by need</h3><p>Rather than one fixed bench, Spectra CC assembles the right mix of disciplines for each project and hands the know-how over to the partner.</p>{cfg.showFilters !== false && filters}</div></div>)
        : (cfg.showFilters ? filters : null)}
      <div className="team" style={grid}>{shown.map(m => <Card key={m.slug} m={m} group="experts" fd={fd} onOpen={() => setOpen({ m, g: 'experts' })} />)}</div>
      {!shown.length && <p className="muted">No expert is listed for this discipline yet.</p>}</div>}
    {open && <Modal cls="m-prof" onClose={() => setOpen(null)}><Profile m={open.m} group={open.g} fd={fd} /></Modal>}
  </>);
}
