'use client';
import Link from 'next/link';
import { useState } from 'react';
import { api } from './api';
export type Row = { id: number; name: string; role: string | null; grp: 'management' | 'expert'; publish_state: 'draft' | 'published'; is_placeholder: number; disciplines: string[] };

function Group({ title, grp, rows }: { title: string; grp: 'management' | 'expert'; rows: Row[] }) {
  const [list, setList] = useState(rows), [msg, setMsg] = useState(''), [pending, setPending] = useState<number | null>(null);
  async function move(i: number, d: number) {
    const j = i + d; if (j < 0 || j >= list.length || pending !== null) return; setPending(list[i].id);
    const n = [...list]; [n[i], n[j]] = [n[j], n[i]]; setList(n);
    const r = await api('/api/admin/team/reorder', 'POST', { grp, ids: n.map(x => x.id) }); if (!r.ok) { setMsg(r.data.error || 'Could not save the order.'); setList(list); } else setMsg('Order saved.'); setPending(null);
  }
  async function toggle(x: Row) {
    if (pending !== null) return; setPending(x.id); const next = x.publish_state === 'published' ? 'draft' : 'published', r = await api(`/api/admin/team/${x.id}`, 'PATCH', { publish_state: next });
    if (r.ok) { setList(list.map(y => (y.id === x.id ? { ...y, publish_state: next } : y))); setMsg(next === 'published' ? 'Published.' : 'Unpublished.'); } else setMsg(r.data.error || 'Failed.'); setPending(null);
  }
  async function del(x: Row) {
    if (!confirm(`Delete "${x.name}"? This cannot be undone.`)) return;
    setPending(x.id); const r = await api(`/api/admin/team/${x.id}`, 'DELETE'); if (r.ok) { setList(list.filter(y => y.id !== x.id)); setMsg('Member deleted.'); } else setMsg(r.data.error || 'Failed.'); setPending(null);
  }
  return (<section className="adm-sec"><div className="adm-sec-h"><h2>{title}</h2><Link className="btn btn-p" href={`/admin/team/new?grp=${grp}`}>Add {grp === 'expert' ? 'expert' : 'member'}</Link></div>
    {msg && <p className={/failed|could not/i.test(msg) ? 'adm-err' : 'adm-ok'} role={/failed|could not/i.test(msg) ? 'alert' : 'status'}>{msg}</p>}
    {!list.length ? <p className="muted">Nobody here yet.</p> : (<table className="adm-table"><thead><tr><th>Name</th><th>Role</th><th>Disciplines</th><th>Status</th><th><span className="sr">Actions</span></th></tr></thead><tbody>
      {list.map((x, i) => (<tr key={x.id}><td><Link href={`/admin/team/${x.id}`}><b>{x.name}</b></Link>{x.is_placeholder ? <span className="chip ghost">Placeholder</span> : null}</td><td>{x.role}</td><td>{x.disciplines.join(', ')}</td>
        <td><button type="button" className={`adm-state ${x.publish_state}`} onClick={() => toggle(x)} disabled={pending !== null} aria-label={`${x.publish_state === 'published' ? 'Unpublish' : 'Publish'} ${x.name}`}>{pending === x.id ? 'Saving…' : x.publish_state === 'published' ? 'Published' : 'Draft'}</button></td>
        <td className="adm-acts"><button type="button" className="adm-ib" aria-label={`Move ${x.name} up`} disabled={i === 0 || pending !== null} onClick={() => move(i, -1)}>↑</button><button type="button" className="adm-ib" aria-label={`Move ${x.name} down`} disabled={i === list.length - 1 || pending !== null} onClick={() => move(i, 1)}>↓</button>
          <Link className="adm-ib" href={`/admin/team/${x.id}`} aria-label={`Edit ${x.name}`}>Edit</Link><button type="button" className="adm-ib" aria-label={`Delete ${x.name}`} onClick={() => del(x)} disabled={pending !== null}>{pending === x.id ? 'Deleting…' : 'Delete'}</button></td></tr>))}</tbody></table>)}</section>);
}
export function TeamList({ management, experts }: { management: Row[]; experts: Row[] }) {
  return <><Group title="Management" grp="management" rows={management} /><Group title="Associated Experts" grp="expert" rows={experts} /></>;
}
