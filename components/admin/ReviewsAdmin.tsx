'use client';
import { useState } from 'react';
import { api } from './api';
export type RRow = { id: number; course: string; slug: string; name: string; email: string; blocked: number; rating: number; comment: string | null; status: 'published' | 'hidden'; created_at: string };
const stars = (n: number) => '★'.repeat(n) + '☆'.repeat(5 - n);

export function ReviewsAdmin({ rows }: { rows: RRow[] }) {
  const [list, setList] = useState(rows), [msg, setMsg] = useState(''), [pending, setPending] = useState<number | null>(null), [only, setOnly] = useState<'all' | 'hidden'>('all');
  const shown = only === 'hidden' ? list.filter(x => x.status === 'hidden') : list;
  async function run(x: RRow, f: () => ReturnType<typeof api>, apply: () => void, ok: string) {
    if (pending !== null) return; setPending(x.id); const r = await f();
    if (r.ok) { apply(); setMsg(ok); } else setMsg(r.data.error || 'Failed.'); setPending(null);
  }
  const toggle = (x: RRow) => run(x, () => api(`/api/admin/reviews/${x.id}`, 'PATCH', { status: x.status === 'published' ? 'hidden' : 'published' }),
    () => setList(list.map(y => y.id === x.id ? { ...y, status: x.status === 'published' ? 'hidden' : 'published' } : y)), x.status === 'published' ? 'Review hidden.' : 'Review published.');
  const del = (x: RRow) => { if (confirm(`Delete this review by ${x.name}? This cannot be undone.`)) run(x, () => api(`/api/admin/reviews/${x.id}`, 'DELETE'), () => setList(list.filter(y => y.id !== x.id)), 'Review deleted.'); };
  const block = (x: RRow) => {
    const b = !x.blocked; if (b && !confirm(`Block ${x.email}? They will be signed out and ALL their reviews will be hidden.`)) return;
    run(x, () => api(`/api/admin/reviews/${x.id}`, 'PATCH', { blocked: b }),
      () => setList(list.map(y => y.email === x.email ? { ...y, blocked: b ? 1 : 0, status: b ? 'hidden' : y.status } : y)), b ? 'Reviewer blocked.' : 'Reviewer unblocked.');
  };
  return (<section className="adm-sec"><div className="adm-sec-h"><h2>{shown.length} {shown.length === 1 ? 'review' : 'reviews'}</h2>
    <label className="adm-f" style={{ display: 'flex', alignItems: 'center', gap: 8 }}><span>Show</span><select value={only} onChange={e => setOnly(e.target.value as 'all' | 'hidden')}><option value="all">All</option><option value="hidden">Hidden only</option></select></label></div>
    {msg && <p className={/failed/i.test(msg) ? 'adm-err' : 'adm-ok'} role={/failed/i.test(msg) ? 'alert' : 'status'}>{msg}</p>}
    {!shown.length ? <p className="muted">Nothing here yet.</p> : (<div className="adm-table-ed"><table className="adm-table"><thead><tr><th>Course</th><th>Reviewer</th><th>Rating</th><th>Comment</th><th>Status</th><th><span className="sr">Actions</span></th></tr></thead><tbody>
      {shown.map(x => (<tr key={x.id}><td><a href={`/courses/${x.slug}#reviews`} target="_blank" rel="noopener noreferrer"><b>{x.course}</b></a><br /><small className="muted">{x.created_at.slice(0, 10)}</small></td>
        <td><b>{x.name}</b><br /><small className="muted">{x.email}</small>{!!x.blocked && <span className="chip ghost">Blocked</span>}</td>
        <td title={`${x.rating} / 5`} style={{ whiteSpace: 'nowrap' }}>{stars(x.rating)}</td>
        <td style={{ maxWidth: 360, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{x.comment || <span className="muted">(no comment)</span>}</td>
        <td><span className={`adm-state ${x.status}`}>{x.status === 'published' ? 'Published' : 'Hidden'}</span></td>
        <td className="adm-acts"><button type="button" className="adm-ib" disabled={pending !== null} onClick={() => toggle(x)}>{x.status === 'published' ? 'Hide' : 'Show'}</button>
          <button type="button" className="adm-ib" disabled={pending !== null} onClick={() => del(x)}>Delete</button>
          <button type="button" className="adm-ib" disabled={pending !== null} onClick={() => block(x)}>{x.blocked ? 'Unblock' : 'Block'}</button></td></tr>))}</tbody></table></div>)}</section>);
}
