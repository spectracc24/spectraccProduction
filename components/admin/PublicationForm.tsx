'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api, revealFirstError } from './api';
import { Field, TagsInput, ImageField } from './fields';
import { BlockEditor, type Blk } from './BlockEditor';
import { FilesEditor, LinksEditor, FeatureField, type FileRow, type LinkRow, type FeatureData } from './Resources';

export type PubData = { id?: number; slug: string; title: string; type: string; date: string; authors: string; summary: string; citation: string; tags: string[]; image_key: string | null; feature: FeatureData; feature_visible: boolean; files: FileRow[]; links: LinkRow[]; blocks: Blk[]; featured: boolean; display_status: 'soon' | null; is_sample: boolean; publish_state: 'draft' | 'published' };
const TYPES = ['Article', 'Guideline', 'Institutional report', 'Policy brief', 'Research article'];

export function PublicationForm({ initial, types }: { initial: PubData; types: string[] }) {
  const router = useRouter(), [d, setD] = useState(initial), [err, setErr] = useState<{ error?: string; field?: string }>({}), [busy, setBusy] = useState(false), [saved, setSaved] = useState(false);
  const up = <K extends keyof PubData>(k: K, v: PubData[K]) => { setD(p => ({ ...p, [k]: v })); setSaved(false); };
  const fe = (f: string) => (err.field === f ? err.error : undefined);
  async function save(state: 'draft' | 'published') {
    setBusy(true); setErr({}); setSaved(false);
    const body = { ...d, publish_state: state } as Partial<PubData>; delete body.id;
    const r = d.id ? await api(`/api/admin/publications/${d.id}`, 'PUT', body) : await api<{ id: number; slug: string }>('/api/admin/publications', 'POST', body);
    setBusy(false); if (!r.ok) { setErr({ error: r.data.error || 'Could not save.', field: r.data.field }); revealFirstError(); return; }
    setD({ ...d, publish_state: state, slug: (r.data as { slug?: string }).slug || d.slug }); setSaved(true);
    if (!d.id) router.replace(`/admin/publications/${(r.data as { id: number }).id}`);
  }
  const t = (k: keyof PubData, label: string, o: { hint?: string; list?: string } = {}) => (<Field label={label} hint={o.hint} error={fe(k)}><input list={o.list} value={String(d[k] ?? '')} onChange={e => up(k, e.target.value as never)} /></Field>);
  const all = Array.from(new Set([...TYPES, ...types]));
  return (<form className="adm-form" onSubmit={e => { e.preventDefault(); save(d.publish_state); }} noValidate>
    <div className="adm-cols"><div className="adm-col">
      {t('title', 'Title')}{t('type', 'Type', { list: 'pub-types', hint: 'Used for the filter buttons on the Publications page.' })}<datalist id="pub-types">{all.map(x => <option key={x} value={x} />)}</datalist>
      {t('date', 'Publication date', { hint: 'Write 2026, 2026-03 or 2026-03-15. The list is sorted by this date.' })}{t('authors', 'Authors')}
      <Field label="Summary (shown in the list)" error={fe('summary')}><textarea rows={5} value={d.summary} onChange={e => up('summary', e.target.value)} /></Field>
      <Field label="How to cite" hint="Shown in a 'Cite as' box on the publication page." error={fe('citation')}><textarea rows={3} value={d.citation} onChange={e => up('citation', e.target.value)} /></Field>
      <TagsInput label="Tags" tags={d.tags} onChange={v => up('tags', v)} error={fe('tags')} />
    </div><div className="adm-col">
        <ImageField label="Cover image" value={d.image_key} onChange={v => up('image_key', v)} error={fe('image_key')} />
        <FeatureField feature={d.feature} visible={d.feature_visible} onChange={(f, v) => { setD(p => ({ ...p, feature: f, feature_visible: v })); setSaved(false); }} kinds={[{ id: 'lc', label: 'Land cover' }, { id: 'carbon', label: 'Carbon' }, { id: 'grid', label: 'Grid / sampling' }]} error={fe('feature')} />
        <FilesEditor files={d.files} onChange={v => up('files', v)} error={fe('files')} />
        <LinksEditor links={d.links} onChange={v => up('links', v)} error={fe('links')} />
      </div></div>
    <fieldset className="adm-list"><legend>Publication content</legend><small className="muted">The full text shown on the publication page. If you leave it empty, the page shows the summary.</small>
      {/* <BlockEditor blocks={d.blocks} onChange={v => up('blocks', v)} error={fe('blocks')} /></fieldset> */}
      <BlockEditor blocks={d.blocks}
        onChange={v => up('blocks', v)}
        scope="publications"
        error={fe('blocks')} /></fieldset>
    <fieldset className="adm-list"><legend>Display</legend>
      <label className="adm-check"><input type="checkbox" checked={d.featured} onChange={e => up('featured', e.target.checked)} />Featured (leads the list when the list uses the "featured" layout)</label>
      <label className="adm-check"><input type="checkbox" checked={d.display_status === 'soon'} onChange={e => up('display_status', e.target.checked ? 'soon' : null)} />Mark as "Coming soon" (shown in the list but cannot be opened)</label>
      <label className="adm-check"><input type="checkbox" checked={d.is_sample} onChange={e => up('is_sample', e.target.checked)} />Sample entry (shows a "Sample entry" label)</label></fieldset>
    <fieldset className="adm-list"><legend>Web address</legend>{t('slug', 'URL name', { hint: d.id ? `Public page: /publications/${d.slug}. Changing it breaks links people already have.` : 'Leave empty to create it from the title.' })}</fieldset>
    <div className="adm-actions">
      {err.error && !err.field && <p className="adm-err" role="alert">{err.error}</p>}{err.field && <p className="adm-err" role="alert">Please fix the highlighted field: {err.error}</p>}{saved && <p className="adm-ok" role="status">Saved.</p>}
      <button type="button" className="btn btn-o" disabled={busy} onClick={() => save('draft')}>{busy ? 'Saving…' : d.publish_state === 'published' ? 'Unpublish (save as draft)' : 'Save draft'}</button>
      <button type="button" className="btn btn-p" disabled={busy} onClick={() => save('published')}>{busy ? 'Publishing…' : d.publish_state === 'published' ? 'Save changes' : 'Publish'}</button></div>
  </form>);
}
