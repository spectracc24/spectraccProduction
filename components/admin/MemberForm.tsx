'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api, revealFirstError } from './api';
import { Field, StringList, TagsInput, ImageField } from './fields';

export type MemberData = { id?: number; grp: 'management' | 'expert'; name: string; role: string; bio: string; photo_key: string | null; education: string[]; experience: string[]; tags: string[]; email: string; linkedin: string; website: string; orcid: string; scholar: string; researchgate: string; discipline_ids: number[]; publish_state: 'draft' | 'published' };

export function MemberForm({ initial, disciplines }: { initial: MemberData; disciplines: { id: number; name: string }[] }) {
  const router = useRouter(), [d, setD] = useState(initial), [err, setErr] = useState<{ error?: string; field?: string }>({}), [busy, setBusy] = useState(false), [saved, setSaved] = useState(false);
  const up = <K extends keyof MemberData>(k: K, v: MemberData[K]) => { setD(p => ({ ...p, [k]: v })); setSaved(false); };
  const fe = (f: string) => (err.field === f ? err.error : undefined);
  async function save(state: 'draft' | 'published') {
    setBusy(true); setErr({}); setSaved(false);
    const body = { ...d, publish_state: state }; delete (body as { id?: number }).id;
    const r = d.id ? await api(`/api/admin/team/${d.id}`, 'PUT', body) : await api<{ id: number }>('/api/admin/team', 'POST', body);
    setBusy(false);
    if (!r.ok) { setErr({ error: r.data.error || 'Could not save.', field: r.data.field }); revealFirstError(); return; }
    setD({ ...d, publish_state: state }); setSaved(true);
    if (!d.id) router.replace(`/admin/team/${(r.data as { id: number }).id}`);
  }
  const text = (k: keyof MemberData, label: string, o: { type?: string; hint?: string } = {}) => (<Field label={label} hint={o.hint} error={fe(k)}><input type={o.type || 'text'} value={d[k] as string} onChange={e => up(k, e.target.value as never)} /></Field>);
  return (<form className="adm-form" onSubmit={e => { e.preventDefault(); save(d.publish_state); }} noValidate>
    <div className="adm-cols">
      <div className="adm-col">
        <Field label="Group" error={fe('grp')}><select value={d.grp} onChange={e => up('grp', e.target.value as MemberData['grp'])}><option value="management">Management</option><option value="expert">Associated expert</option></select></Field>
        {text('name', 'Full name')}{text('role', 'Role / title')}
        <Field label="Biography" hint="Separate paragraphs with a blank line." error={fe('bio')}><textarea rows={8} value={d.bio} onChange={e => up('bio', e.target.value)} /></Field>
        <TagsInput label="Expertise tags" tags={d.tags} onChange={v => up('tags', v)} error={fe('tags')} />
      </div>
      <div className="adm-col">
        <ImageField label="Photo" value={d.photo_key} onChange={v => up('photo_key', v)} error={fe('photo_key')} hint="Paste a public image URL (Google Drive share link or direct image URL)." />
        <fieldset className="adm-list"><legend>Disciplines</legend>{fe('discipline_ids') && <small className="adm-err">{fe('discipline_ids')}</small>}
          {disciplines.length === 0 ? <small className="muted">No disciplines yet. Add them under Disciplines.</small> : disciplines.map(x => (<label className="adm-check" key={x.id}><input type="checkbox" checked={d.discipline_ids.includes(x.id)} onChange={e => up('discipline_ids', e.target.checked ? [...d.discipline_ids, x.id] : d.discipline_ids.filter(i => i !== x.id))} />{x.name}</label>))}</fieldset>
        <StringList label="Education" items={d.education} onChange={v => up('education', v)} error={fe('education')} />
        <StringList label="Experience" items={d.experience} onChange={v => up('experience', v)} error={fe('experience')} />
      </div>
    </div>
    <fieldset className="adm-list"><legend>Professional links</legend><div className="adm-cols">
      {text('email', 'Email', { type: 'email' })}{text('linkedin', 'LinkedIn URL')}{text('website', 'Website URL')}{text('orcid', 'ORCID URL')}{text('scholar', 'Google Scholar URL')}{text('researchgate', 'ResearchGate URL')}</div></fieldset>
    <div className="adm-actions">
      {err.error && !err.field && <p className="adm-err" role="alert">{err.error}</p>}{err.field && <p className="adm-err" role="alert">Please fix the highlighted field: {err.error}</p>}
      {saved && <p className="adm-ok" role="status">Saved.</p>}
      <button type="button" className="btn btn-o" disabled={busy} onClick={() => save('draft')}>{busy ? 'Saving…' : d.publish_state === 'published' ? 'Unpublish (save as draft)' : 'Save draft'}</button>
      <button type="button" className="btn btn-p" disabled={busy} onClick={() => save('published')}>{busy ? 'Publishing…' : d.publish_state === 'published' ? 'Save changes' : 'Publish'}</button></div>
  </form>);
}
