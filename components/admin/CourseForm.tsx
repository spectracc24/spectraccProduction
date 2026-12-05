'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api, revealFirstError } from './api';
import { Field, StringList, ImageField } from './fields';
export type CourseData = { id?: number; slug: string; title: string; category: string; access_type: 'free' | 'paid'; format: string; level: string; duration: string; summary: string; description: string; learning_outcomes: string[]; audience: string; provider: string; price: string; visitors_manual: number; buyers_manual: number; access_url: string; image_key: string | null; publish_state: 'draft' | 'published' };

export function CourseForm({ initial, categories }: { initial: CourseData; categories: string[] }) {
  const router = useRouter(), [d, setD] = useState(initial), [err, setErr] = useState<{ error?: string; field?: string }>({}), [busy, setBusy] = useState(false), [saved, setSaved] = useState(false);
  const up = <K extends keyof CourseData>(k: K, v: CourseData[K]) => { setD(p => ({ ...p, [k]: v })); setSaved(false); };
  const fe = (f: string) => (err.field === f ? err.error : undefined);
  async function save(state: 'draft' | 'published') {
    setBusy(true); setErr({}); setSaved(false);
    const body = { ...d, publish_state: state } as Partial<CourseData>; delete body.id;
    const r = d.id ? await api(`/api/admin/courses/${d.id}`, 'PUT', body) : await api<{ id: number; slug: string }>('/api/admin/courses', 'POST', body);
    setBusy(false); if (!r.ok) { setErr({ error: r.data.error || 'Could not save.', field: r.data.field }); revealFirstError(); return; }
    setD({ ...d, publish_state: state, slug: (r.data as { slug?: string }).slug || d.slug }); setSaved(true);
    if (!d.id) router.replace(`/admin/courses/${(r.data as { id: number }).id}`);
  }
  const t = (k: keyof CourseData, label: string, o: { hint?: string; list?: string; type?: string } = {}) => (<Field label={label} hint={o.hint} error={fe(k)}><input type={o.type || 'text'} list={o.list} value={String(d[k] ?? '')} onChange={e => up(k, (o.type === 'number' ? Number(e.target.value || 0) : e.target.value) as never)} /></Field>);
  return (<form className="adm-form" onSubmit={e => { e.preventDefault(); save(d.publish_state); }} noValidate>
    <div className="adm-cols"><div className="adm-col">
      {t('title', 'Title')}
      <Field label="Access" error={fe('access_type')}><select value={d.access_type} onChange={e => up('access_type', e.target.value as 'free' | 'paid')}><option value="free">Free</option><option value="paid">Paid</option></select></Field>
      {d.access_type === 'paid' && t('price', 'Price', { hint: 'Shown as written, e.g. "Rp 250.000". Payment happens on the external platform.' })}
      {t('category', 'Category', { list: 'course-cats' })}<datalist id="course-cats">{categories.map(c => <option key={c} value={c} />)}</datalist>
      {t('format', 'Format', { hint: 'e.g. Video course, Self-paced' })}{t('level', 'Level')}{t('duration', 'Duration')}{t('provider', 'Provider')}
      {t('access_url', 'External access link', { hint: 'https://… The course itself is hosted on this platform. Leave empty if there is no link yet: visitors will see "not currently available".' })}
    </div><div className="adm-col">
      <ImageField label="Course image" value={d.image_key} onChange={v => up('image_key', v)} error={fe('image_key')} />
      <Field label="Summary (shown on the course card)" error={fe('summary')}><textarea rows={3} value={d.summary} onChange={e => up('summary', e.target.value)} /></Field>
      <Field label="About this learning resource" hint="Separate paragraphs with a blank line." error={fe('description')}><textarea rows={8} value={d.description} onChange={e => up('description', e.target.value)} /></Field>
      <StringList label="What you will learn" items={d.learning_outcomes} onChange={v => up('learning_outcomes', v)} error={fe('learning_outcomes')} />
      <Field label="Who is this for?" error={fe('audience')}><textarea rows={3} value={d.audience} onChange={e => up('audience', e.target.value)} /></Field>
    </div></div>
    <fieldset className="adm-list"><legend>Display counters (entered by hand)</legend>
      <small className="muted">These two numbers are NOT measured. They are typed in here and shown on the course page together with a note saying so. Keep them honest or leave them at 0.</small>
      <div className="adm-cols">{t('visitors_manual', 'Visitors (free courses)', { type: 'number' })}{t('buyers_manual', 'Buyers (paid courses)', { type: 'number' })}</div></fieldset>
    <fieldset className="adm-list"><legend>Web address</legend>{t('slug', 'URL name', { hint: d.id ? `Public page: /courses/${d.slug}. Changing it breaks links that people already have.` : 'Leave empty to create it from the title.' })}</fieldset>
    <div className="adm-actions">
      {err.error && !err.field && <p className="adm-err" role="alert">{err.error}</p>}{err.field && <p className="adm-err" role="alert">Please fix the highlighted field: {err.error}</p>}{saved && <p className="adm-ok" role="status">Saved.</p>}
      <button type="button" className="btn btn-o" disabled={busy} onClick={() => save('draft')}>{busy ? 'Saving…' : d.publish_state === 'published' ? 'Unpublish (save as draft)' : 'Save draft'}</button>
      <button type="button" className="btn btn-p" disabled={busy} onClick={() => save('published')}>{busy ? 'Publishing…' : d.publish_state === 'published' ? 'Save changes' : 'Publish'}</button></div>
  </form>);
}
