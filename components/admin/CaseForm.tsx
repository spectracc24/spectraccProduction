'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api, revealFirstError } from './api';
import { Field, StringList, TagsInput, ImageField } from './fields';
import { BlockEditor, type Blk } from './BlockEditor';
import { FilesEditor, LinksEditor, FeatureField, type FileRow, type LinkRow, type FeatureData } from './Resources';

export type CaseData = { id?: number; slug: string; title: string; pillar: string; client: string; period: string; context: string; approach: string[]; outcome: string; tags: string[]; image_key: string | null; caption: string; feature: FeatureData; feature_visible: boolean; files: FileRow[]; links: LinkRow[]; blocks: Blk[]; display_status: 'soon' | null; is_sample: boolean; publish_state: 'draft' | 'published' };
const PILLARS = ['Technical support', 'Applied studies', 'Training'];

export function CaseForm({ initial, pillars }: { initial: CaseData; pillars: string[] }) {
  const router = useRouter(), [d, setD] = useState(initial), [err, setErr] = useState<{ error?: string; field?: string }>({}), [busy, setBusy] = useState(false), [saved, setSaved] = useState(false);
  const up = <K extends keyof CaseData>(k: K, v: CaseData[K]) => { setD(p => ({ ...p, [k]: v })); setSaved(false); };
  const fe = (f: string) => (err.field === f ? err.error : undefined);
  async function save(state: 'draft' | 'published') {
    setBusy(true); setErr({}); setSaved(false);
    const body = { ...d, publish_state: state } as Partial<CaseData>; delete body.id;
    const r = d.id ? await api(`/api/admin/cases/${d.id}`, 'PUT', body) : await api<{ id: number; slug: string }>('/api/admin/cases', 'POST', body);
    setBusy(false); if (!r.ok) { setErr({ error: r.data.error || 'Could not save.', field: r.data.field }); revealFirstError(); return; }
    setD({ ...d, publish_state: state, slug: (r.data as { slug?: string }).slug || d.slug }); setSaved(true);
    if (!d.id) router.replace(`/admin/cases/${(r.data as { id: number }).id}`);
  }
  const t = (k: keyof CaseData, label: string, o: { hint?: string; list?: string } = {}) => (<Field label={label} hint={o.hint} error={fe(k)}><input list={o.list} value={String(d[k] ?? '')} onChange={e => up(k, e.target.value as never)} /></Field>);
  const all = Array.from(new Set([...PILLARS, ...pillars]));
  return (<form className="adm-form" onSubmit={e => { e.preventDefault(); save(d.publish_state); }} noValidate>
    <div className="adm-cols"><div className="adm-col">
      {t('title', 'Title')}{t('pillar', 'Practice pillar', { list: 'case-pillars', hint: 'Used for the filter buttons on the Case Studies page.' })}<datalist id="case-pillars">{all.map(p => <option key={p} value={p} />)}</datalist>
      {t('client', 'Partner / client')}{t('period', 'Period')}
      <TagsInput label="Tags" tags={d.tags} onChange={v => up('tags', v)} error={fe('tags')} />
    </div><div className="adm-col">
        <ImageField label="Image" value={d.image_key} onChange={v => up('image_key', v)} error={fe('image_key')} />
        <Field label="Image caption" error={fe('caption')}><input value={d.caption} onChange={e => up('caption', e.target.value)} /></Field>
        <FeatureField feature={d.feature} visible={d.feature_visible} onChange={(f, v) => { setD(p => ({ ...p, feature: f, feature_visible: v })); setSaved(false); }}
          kinds={[{ id: 'compare', label: 'Before / after slider (land cover)' }, { id: 'lc', label: 'Land cover' }, { id: 'carbon', label: 'Carbon' }, { id: 'grid', label: 'Grid / sampling' }]} error={fe('feature')} />
      </div></div>
    <fieldset className="adm-list"><legend>The story</legend>
      <Field label="Context: the situation or problem at the start" error={fe('context')}><textarea rows={5} value={d.context} onChange={e => up('context', e.target.value)} /></Field>
      <StringList label="Approach: the steps we took, in order" items={d.approach} onChange={v => up('approach', v)} error={fe('approach')} />
      <Field label="Outcome: what the partner gained" error={fe('outcome')}><textarea rows={5} value={d.outcome} onChange={e => up('outcome', e.target.value)} /></Field></fieldset>
    <FilesEditor files={d.files} onChange={v => up('files', v)} error={fe('files')} />
    <LinksEditor links={d.links} onChange={v => up('links', v)} error={fe('links')} />
    <fieldset className="adm-list"><legend>Extra content (optional)</legend><small className="muted">Additional blocks shown on the case study page after Context, Approach and Outcome. They add to the story and never replace it.</small>
      {/* <BlockEditor blocks={d.blocks} onChange={v => up('blocks', v)} error={fe('blocks')} /></fieldset> */}
      <BlockEditor blocks={d.blocks}
        onChange={v => up('blocks', v)}
        scope="cases"
        error={fe('blocks')} /></fieldset>
    <fieldset className="adm-list"><legend>Display</legend>
      <label className="adm-check"><input type="checkbox" checked={d.display_status === 'soon'} onChange={e => up('display_status', e.target.checked ? 'soon' : null)} />Mark as "Coming soon" (shown in the list but cannot be opened)</label>
      <label className="adm-check"><input type="checkbox" checked={d.is_sample} onChange={e => up('is_sample', e.target.checked)} />Sample entry (shows a "Sample entry" label)</label></fieldset>
    <fieldset className="adm-list"><legend>Web address</legend>{t('slug', 'URL name', { hint: d.id ? `Public page: /case-studies/${d.slug}. Changing it breaks links people already have.` : 'Leave empty to create it from the title.' })}</fieldset>
    <div className="adm-actions">
      {err.error && !err.field && <p className="adm-err" role="alert">{err.error}</p>}{err.field && <p className="adm-err" role="alert">Please fix the highlighted field: {err.error}</p>}{saved && <p className="adm-ok" role="status">Saved.</p>}
      <button type="button" className="btn btn-o" disabled={busy} onClick={() => save('draft')}>{busy ? 'Saving…' : d.publish_state === 'published' ? 'Unpublish (save as draft)' : 'Save draft'}</button>
      <button type="button" className="btn btn-p" disabled={busy} onClick={() => save('published')}>{busy ? 'Publishing…' : d.publish_state === 'published' ? 'Save changes' : 'Publish'}</button></div>
  </form>);
}
