'use client';
import { useState } from 'react';
import { api } from './api';
import { Field } from './fields';

function useSave(url: string) {
  const [busy, setBusy] = useState(false), [msg, setMsg] = useState<{ ok: boolean; text: string; field?: string } | null>(null);
  async function save(body: unknown) {
    setBusy(true); setMsg(null); const r = await api(url, 'PUT', body); setBusy(false);
    if (r.ok) { setMsg({ ok: true, text: 'Saved.' }); } else setMsg({ ok: false, text: r.data.error || 'Could not save.', field: r.data.field });
  }
  return { busy, msg, save };
}
const Status = ({ msg }: { msg: { ok: boolean; text: string } | null }) => msg ? <p className={msg.ok ? 'adm-ok' : 'adm-err'} role={msg.ok ? 'status' : 'alert'}>{msg.text}</p> : null;

/* ---------- contact + site ---------- */
export type SiteData = { email: string; phone: string; address: string; website: string; region: string; meta_title: string; meta_description: string };
export function SiteForm({ initial }: { initial: SiteData }) {
  const [d, setD] = useState(initial), { busy, msg, save } = useSave('/api/admin/settings/site');
  const f = (k: keyof SiteData, label: string, hint?: string, type = 'text') => (<Field label={label} hint={hint} error={msg && !msg.ok && msg.field === k ? msg.text : undefined}><input type={type} value={d[k]} onChange={e => setD({ ...d, [k]: e.target.value })} /></Field>);
  return (<form className="adm-form" onSubmit={e => { e.preventDefault(); save(d); }} noValidate>
    <fieldset className="adm-list"><legend>Contact information</legend><div className="adm-cols">
      {f('email', 'Email', 'Shown on the Contact page. Leave empty to show "being set up".', 'email')}{f('phone', 'Phone')}{f('address', 'Address')}{f('website', 'Website', 'https://…')}</div></fieldset>
    <fieldset className="adm-list"><legend>Region</legend>{f('region', 'Region / location', 'Shown on the Contact page and in the footer.')}</fieldset>
    <fieldset className="adm-list"><legend>Search and sharing</legend>
      {f('meta_title', 'Site title', 'The title of the home page in search results and browser tabs (up to 70 characters). Empty = the default.')}
      <Field label="Site description" hint="Shown under the title in search results (up to 300 characters). Empty = the default." error={msg && !msg.ok && msg.field === 'meta_description' ? msg.text : undefined}><textarea rows={3} value={d.meta_description} onChange={e => setD({ ...d, meta_description: e.target.value })} /></Field></fieldset>
    <div className="adm-actions"><Status msg={msg} /><button className="btn btn-p" type="submit" disabled={busy}>Save</button></div></form>);
}

/* ---------- social links ---------- */
export type SocialRow = { platform: string; label: string; handle: string; url: string; description: string; cta: string; featured: boolean };
export function SocialForm({ initial, platforms }: { initial: SocialRow[]; platforms: string[] }) {
  const [rows, setRows] = useState(initial), { busy, msg, save } = useSave('/api/admin/settings/social');
  const set = (i: number, p: Partial<SocialRow>) => setRows(rows.map((r, j) => (j === i ? { ...r, ...p } : r)));
  const move = (i: number, d: number) => { const n = [...rows], j = i + d; if (j < 0 || j >= n.length) return; [n[i], n[j]] = [n[j], n[i]]; setRows(n); };
  return (<form className="adm-form" onSubmit={e => { e.preventDefault(); save({ links: rows }); }} noValidate>
    <small className="muted">A link without an address is kept here but not shown on the site. The first link marked Featured is highlighted on the Find us section.</small>
    {rows.map((r, i) => (<fieldset className="adm-list" key={i}><legend>{r.label || `Link ${i + 1}`}</legend>
      <div className="adm-cols"><Field label="Platform"><select value={r.platform} onChange={e => set(i, { platform: e.target.value })}>{platforms.map(p => <option key={p} value={p}>{p}</option>)}</select></Field>
        <Field label="Label"><input value={r.label} onChange={e => set(i, { label: e.target.value })} /></Field><Field label="Handle (e.g. @name)"><input value={r.handle} onChange={e => set(i, { handle: e.target.value })} /></Field>
        <Field label="Address (https://…)"><input value={r.url} onChange={e => set(i, { url: e.target.value })} /></Field><Field label="Short description"><input value={r.description} onChange={e => set(i, { description: e.target.value })} /></Field>
        <Field label="Button text"><input value={r.cta} onChange={e => set(i, { cta: e.target.value })} /></Field></div>
      <label className="adm-check"><input type="checkbox" checked={r.featured} onChange={e => set(i, { featured: e.target.checked })} />Featured</label>
      <div className="adm-acts" style={{ justifyContent: 'flex-start' }}><button type="button" className="adm-ib" disabled={i === 0} onClick={() => move(i, -1)}>↑ Move up</button><button type="button" className="adm-ib" disabled={i === rows.length - 1} onClick={() => move(i, 1)}>↓ Move down</button><button type="button" className="adm-ib" onClick={() => setRows(rows.filter((_, j) => j !== i))}>Remove</button></div></fieldset>))}
    {rows.length < 20 && <button type="button" className="btn btn-o adm-add" onClick={() => setRows([...rows, { platform: 'linkedin', label: '', handle: '', url: '', description: '', cta: '', featured: false }])}>Add link</button>}
    <div className="adm-actions"><Status msg={msg} /><button className="btn btn-p" type="submit" disabled={busy}>Save social links</button></div></form>);
}

/* ---------- page visibility ---------- */
const PAGE_LABEL: Record<string, string> = { team: 'Our Team', 'case-studies': 'Case Studies', projects: 'Projects', publications: 'Publications', courses: 'Course' };
export function PagesForm({ initial }: { initial: Record<string, string> }) {
  const [s, setS] = useState(initial), { busy, msg, save } = useSave('/api/admin/settings/pages');
  return (<form className="adm-form" onSubmit={e => { e.preventDefault(); save({ status: s }); }}>
    <small className="muted"><b>Live</b>: visible. <b>Coming soon</b>: stays in the menu with a "Soon" badge; the page says it is coming and shows no content. <b>Hidden</b>: removed from the menu; visiting it goes to the home page.</small>
    <div className="adm-cols">{Object.keys(PAGE_LABEL).map(p => (<Field key={p} label={PAGE_LABEL[p]}><select value={s[p] || 'live'} onChange={e => setS({ ...s, [p]: e.target.value })}><option value="live">Live</option><option value="soon">Coming soon</option><option value="hidden">Hidden</option></select></Field>))}</div>
    <div className="adm-actions"><Status msg={msg} /><button className="btn btn-p" type="submit" disabled={busy}>Save page visibility</button></div></form>);
}

/* ---------- list display ---------- */
export type ListCfg = { layout: string; columns: number; filters: boolean; search: boolean; sort: string; pageSize: number; sampleNote: string };
export type TeamCfg = { columns: number; showNetwork: boolean; showFilters: boolean };
function ListCard({ module, title, initial }: { module: string; title: string; initial: ListCfg }) {
  const [c, setC] = useState(initial), { busy, msg, save } = useSave('/api/admin/settings/display');
  return (<form className="adm-list" onSubmit={e => { e.preventDefault(); save({ module, config: c }); }} noValidate><legend style={{ font: '700 15px var(--bf)' }}>{title}</legend>
    <div className="adm-cols"><Field label="Layout"><select value={c.layout} onChange={e => setC({ ...c, layout: e.target.value })}>{['grid', 'list', 'featured', 'compact', 'story'].map(x => <option key={x} value={x}>{x}</option>)}</select></Field>
      <Field label="Columns (1 to 4)"><input type="number" min={1} max={4} value={c.columns} onChange={e => setC({ ...c, columns: Number(e.target.value) })} /></Field>
      <Field label="Sort order"><select value={c.sort} onChange={e => setC({ ...c, sort: e.target.value })}><option value="manual">Manual (as ordered in the admin)</option><option value="date-desc">Newest first</option><option value="date-asc">Oldest first</option><option value="title">Title A to Z</option></select></Field>
      <Field label="Items per page (0 = show all)"><input type="number" min={0} max={50} value={c.pageSize} onChange={e => setC({ ...c, pageSize: Number(e.target.value) })} /></Field></div>
    <label className="adm-check"><input type="checkbox" checked={c.filters} onChange={e => setC({ ...c, filters: e.target.checked })} />Show filter buttons</label>
    <label className="adm-check"><input type="checkbox" checked={c.search} onChange={e => setC({ ...c, search: e.target.checked })} />Show search box</label>
    <Field label="Note above the list (optional)" hint="For example, to say that entries are samples."><input value={c.sampleNote} onChange={e => setC({ ...c, sampleNote: e.target.value })} /></Field>
    <div className="adm-actions"><Status msg={msg} /><button className="btn btn-o" type="submit" disabled={busy}>Save {title.toLowerCase()}</button></div></form>);
}
function TeamCard({ initial }: { initial: TeamCfg }) {
  const [c, setC] = useState(initial), { busy, msg, save } = useSave('/api/admin/settings/display');
  return (<form className="adm-list" onSubmit={e => { e.preventDefault(); save({ module: 'team', config: c }); }} noValidate><legend style={{ font: '700 15px var(--bf)' }}>Team</legend>
    <div className="adm-cols"><Field label="Cards per row (1 to 6)"><input type="number" min={1} max={6} value={c.columns} onChange={e => setC({ ...c, columns: Number(e.target.value) })} /></Field></div>
    <label className="adm-check"><input type="checkbox" checked={c.showNetwork} onChange={e => setC({ ...c, showNetwork: e.target.checked })} />Show the expert network diagram</label>
    <label className="adm-check"><input type="checkbox" checked={c.showFilters} onChange={e => setC({ ...c, showFilters: e.target.checked })} />Show discipline filter buttons</label>
    <div className="adm-actions"><Status msg={msg} /><button className="btn btn-o" type="submit" disabled={busy}>Save team</button></div></form>);
}
export function DisplayForms({ lists, team }: { lists: { module: string; title: string; cfg: ListCfg }[]; team: TeamCfg }) {
  return <div className="adm-form">{lists.map(l => <ListCard key={l.module} module={l.module} title={l.title} initial={l.cfg} />)}<TeamCard initial={team} /></div>;
}
