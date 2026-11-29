'use client';
import { useState } from 'react';
import { api } from './api';
type D = { id: number; name: string; description: string; members: number };
export function DisciplineManager({ initial }: { initial: D[] }) {
  const [list, setList] = useState(initial), [msg, setMsg] = useState(''), [nn, setNn] = useState(''), [nd, setNd] = useState('');
  const fail = (e?: string) => setMsg(e || 'Something went wrong.');
  async function add() {
    setMsg(''); const r = await api<{ id: number }>('/api/admin/disciplines', 'POST', { name: nn, description: nd });
    if (!r.ok) return fail(r.data.error); setList([...list, { id: (r.data as { id: number }).id, name: nn.trim(), description: nd.trim(), members: 0 }]); setNn(''); setNd('');
  }
  async function saveOne(x: D) { setMsg(''); const r = await api(`/api/admin/disciplines/${x.id}`, 'PUT', { name: x.name, description: x.description }); if (!r.ok) fail(r.data.error); else { setMsg('Saved.'); } }
  async function del(x: D) {
    if (!confirm(`Delete "${x.name}"?${x.members ? ` It is assigned to ${x.members} ${x.members === 1 ? 'person' : 'people'}; they will lose it.` : ''}`)) return;
    const r = await api(`/api/admin/disciplines/${x.id}`, 'DELETE'); if (!r.ok) return fail(r.data.error); setList(list.filter(y => y.id !== x.id));
  }
  async function move(i: number, d: number) {
    const j = i + d; if (j < 0 || j >= list.length) return; const n = [...list]; [n[i], n[j]] = [n[j], n[i]]; setList(n);
    const r = await api('/api/admin/disciplines/reorder', 'POST', { ids: n.map(x => x.id) }); if (!r.ok) { fail(r.data.error); setList(list); } else setMsg('');
  }
  const edit = (id: number, k: 'name' | 'description', v: string) => setList(list.map(x => (x.id === id ? { ...x, [k]: v } : x)));
  return (<div className="adm-disc">{msg && <p className={msg === 'Saved.' ? 'adm-ok' : 'adm-err'} role="status">{msg}</p>}
    {list.map((x, i) => (<div className="adm-disc-row" key={x.id}><label className="adm-f"><span>Name</span><input value={x.name} onChange={e => edit(x.id, 'name', e.target.value)} /></label>
      <label className="adm-f"><span>Description (shown when an expert has no biography)</span><textarea rows={2} value={x.description} onChange={e => edit(x.id, 'description', e.target.value)} /></label>
      <div className="adm-acts"><small className="muted">{x.members} assigned</small><button type="button" className="adm-ib" aria-label={`Move ${x.name} up`} disabled={i === 0} onClick={() => move(i, -1)}>↑</button><button type="button" className="adm-ib" aria-label={`Move ${x.name} down`} disabled={i === list.length - 1} onClick={() => move(i, 1)}>↓</button>
        <button type="button" className="btn btn-o" onClick={() => saveOne(x)}>Save</button><button type="button" className="adm-ib" onClick={() => del(x)}>Delete</button></div></div>))}
    <div className="adm-disc-row adm-new"><label className="adm-f"><span>New discipline</span><input value={nn} onChange={e => setNn(e.target.value)} placeholder="e.g. Peatland science" /></label>
      <label className="adm-f"><span>Description</span><textarea rows={2} value={nd} onChange={e => setNd(e.target.value)} /></label><div className="adm-acts"><button type="button" className="btn btn-p" disabled={!nn.trim()} onClick={add}>Add discipline</button></div></div></div>);
}
