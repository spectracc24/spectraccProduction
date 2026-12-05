'use client';
import { useState, type ReactNode } from 'react';

export function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: ReactNode }) {
  return (<label className="adm-f"><span>{label}</span>{children}{hint && <small className="muted">{hint}</small>}{error && <small className="adm-err" role="alert">{error}</small>}</label>);
}
/** One text item per line group: add, edit, remove, reorder with arrows. */
export function StringList({ label, items, onChange, hint, error, placeholder }: { label: string; items: string[]; onChange: (v: string[]) => void; hint?: string; error?: string; placeholder?: string }) {
  const set = (i: number, v: string) => onChange(items.map((x, j) => (j === i ? v : x)));
  const move = (i: number, d: number) => { const n = [...items], j = i + d; if (j < 0 || j >= n.length) return; [n[i], n[j]] = [n[j], n[i]]; onChange(n); };
  return (<fieldset className="adm-list"><legend>{label}</legend>{hint && <small className="muted">{hint}</small>}
    {items.map((x, i) => (<div className="adm-li" key={i}><input value={x} placeholder={placeholder} aria-label={`${label} ${i + 1}`} onChange={e => set(i, e.target.value)} />
      <button type="button" className="adm-ib" aria-label="Move up" onClick={() => move(i, -1)} disabled={i === 0}>↑</button>
      <button type="button" className="adm-ib" aria-label="Move down" onClick={() => move(i, 1)} disabled={i === items.length - 1}>↓</button>
      <button type="button" className="adm-ib" aria-label="Remove" onClick={() => onChange(items.filter((_, j) => j !== i))}>✕</button></div>))}
    <button type="button" className="btn btn-o adm-add" onClick={() => onChange([...items, ''])}>Add</button>{error && <small className="adm-err" role="alert">{error}</small>}</fieldset>);
}
export function TagsInput({ label, tags, onChange, hint, error }: { label: string; tags: string[]; onChange: (v: string[]) => void; hint?: string; error?: string }) {
  const [t, setT] = useState('');
  const add = () => { const v = t.trim(); if (v && !tags.includes(v)) onChange([...tags, v]); setT(''); };
  return (<Field label={label} hint={hint} error={error}><div className="adm-tags">{tags.map(x => <span className="tag" key={x}>{x}<button type="button" aria-label={`Remove ${x}`} onClick={() => onChange(tags.filter(y => y !== x))}>✕</button></span>)}
    <input value={t} placeholder="Type and press Enter" onChange={e => setT(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add(); } }} onBlur={add} /></div></Field>);
}
export function ImageField({ label, value, onChange, error, hint }: { label: string; scope?: string; value: string | null; onChange: (url: string | null) => void; error?: string; hint?: string }) {
  const [err, setErr] = useState('');
  const preview = (v: string) => { try { const u = new URL(v); if (u.hostname.includes('drive.google.com')) { const id = u.pathname.match(/\/file\/d\/([^/]+)/)?.[1] || u.searchParams.get('id'); if (id) return `https://drive.google.com/thumbnail?id=${encodeURIComponent(id)}&sz=w1200`; } return v; } catch { return v; } };
  return (<div className="adm-f"><span>{label}</span>
    <div className="adm-img">{value ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={preview(value)} alt="" loading="lazy" decoding="async" onError={() => setErr('Preview could not load. Check that the Drive file is shared publicly.')} /> : <div className="adm-img-ph">No image</div>}
      <div className="adm-img-act"><Field label="Image URL (Google Drive or direct image link)"><input value={value ?? ''} placeholder="https://drive.google.com/file/d/..." onChange={e => { onChange(e.target.value || null); setErr(''); }} /></Field>
        {value && <button type="button" className="btn btn-o" onClick={() => { onChange(null); setErr(''); }}>Remove</button>}</div></div>
    {hint && <small className="muted">{hint}</small>}{(err || error) && <small className="adm-err" role="alert">{err || error}</small>}</div>);
}
