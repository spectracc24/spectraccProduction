'use client';

import { Field } from './fields';
import { Figure } from '../Figure';

export type FileRow = { label: string; key?: string; url?: string; format?: string | null; size?: string | null };
export type LinkRow = { label: string; url: string };

export function FilesEditor({ files, onChange, error }: { files: FileRow[]; onChange: (f: FileRow[]) => void; scope?: string; error?: string }) {
  const set = (i: number, p: Partial<FileRow>) => onChange(files.map((f, j) => (j === i ? { ...f, ...p } : f)));
  return (<fieldset className="adm-list"><legend>Downloads / documents</legend>
    <small className="muted">Paste a public Google Drive link or another public URL. Files must be shared so visitors can access them.</small>
    {files.map((f, i) => (<div className="adm-file" key={i}>
      <Field label="Label"><input value={f.label} onChange={e => set(i, { label: e.target.value })} /></Field>
      <Field label="File URL"><input value={f.url ?? f.key ?? ''} placeholder="https://drive.google.com/file/d/..." onChange={e => set(i, { url: e.target.value, key: undefined })} /></Field>
      <Field label="Format"><input value={f.format ?? ''} onChange={e => set(i, { format: e.target.value })} /></Field><Field label="Size (optional)"><input value={f.size ?? ''} onChange={e => set(i, { size: e.target.value })} /></Field>
      <div className="adm-acts"><button type="button" className="adm-ib" onClick={() => onChange(files.filter((_, j) => j !== i))}>Remove</button></div></div>))}
    {files.length < 20 && <button type="button" className="btn btn-o adm-add" onClick={() => onChange([...files, { label: '', format: 'PDF' }])}>Add download</button>}
    {error && <small className="adm-err" role="alert">{error}</small>}</fieldset>);
}
export function LinksEditor({ links, onChange, error }: { links: LinkRow[]; onChange: (l: LinkRow[]) => void; error?: string }) {
  const set = (i: number, p: Partial<LinkRow>) => onChange(links.map((l, j) => (j === i ? { ...l, ...p } : l)));
  return (<fieldset className="adm-list"><legend>External links</legend>
    {links.map((l, i) => (<div className="adm-li" key={i}><input aria-label={`Link ${i + 1} label`} placeholder="Label" value={l.label} onChange={e => set(i, { label: e.target.value })} />
      <input aria-label={`Link ${i + 1} address`} placeholder="https://…" value={l.url} onChange={e => set(i, { url: e.target.value })} /><button type="button" className="adm-ib" aria-label="Remove link" onClick={() => onChange(links.filter((_, j) => j !== i))}>✕</button></div>))}
    <button type="button" className="btn btn-o adm-add" onClick={() => onChange([...links, { label: '', url: '' }])}>Add link</button>{error && <small className="adm-err" role="alert">{error}</small>}</fieldset>);
}
export type FeatureData = { kind: string; seed: number; labels?: [string, string] } | null;
export function FeatureField({ feature, visible, onChange, kinds, error }: { feature: FeatureData; visible: boolean; onChange: (f: FeatureData, v: boolean) => void; kinds: { id: string; label: string }[]; error?: string }) {
  return (<fieldset className="adm-list"><legend>Generated figure</legend>
    <small className="muted">An illustrative figure drawn from generated data, not a real map or measurement. It is shown only when it is switched on and no real image is set.</small>
    <div className="adm-cols"><Field label="Type"><select value={feature?.kind ?? ''} onChange={e => onChange(e.target.value ? { kind: e.target.value, seed: feature?.seed ?? 3, labels: e.target.value === 'compare' ? feature?.labels ?? ['2015', '2025'] : undefined } : null, visible)}><option value="">None</option>{kinds.map(k => <option key={k.id} value={k.id}>{k.label}</option>)}</select></Field>
      {feature && <Field label="Variation (1-99)"><input type="number" min={1} max={99} value={feature.seed} onChange={e => onChange({ ...feature, seed: Number(e.target.value) || 1 }, visible)} /></Field>}</div>
    {feature?.kind === 'compare' && <div className="adm-cols"><Field label="Left period label"><input value={feature.labels?.[0] ?? ''} onChange={e => onChange({ ...feature, labels: [e.target.value, feature.labels?.[1] ?? ''] }, visible)} /></Field><Field label="Right period label"><input value={feature.labels?.[1] ?? ''} onChange={e => onChange({ ...feature, labels: [feature.labels?.[0] ?? '', e.target.value] }, visible)} /></Field></div>}
    {feature && <label className="adm-check"><input type="checkbox" checked={visible} onChange={e => onChange(feature, e.target.checked)} />Show this figure on the public page</label>}
    {feature && <div className="adm-fig-prev"><Figure key={`${feature.kind}-${feature.seed}`} feature={feature as never} /></div>}
    {error && <small className="adm-err" role="alert">{error}</small>}</fieldset>);
}
