'use client';
import { Field, StringList, ImageField } from './fields';

export type Blk = { type: string; [k: string]: unknown };
const LABEL: Record<string, string> = { heading: 'Heading', paragraph: 'Paragraph', list: 'List', quote: 'Quote', image: 'Image', gallery: 'Gallery', table: 'Table', references: 'References' };
const blank = (t: string): Blk => t === 'heading' ? { type: t, level: 2, text: '' } : t === 'list' ? { type: t, ordered: false, items: [''] } : t === 'gallery' ? { type: t, images: [] } : t === 'table' ? { type: t, head: ['', ''], rows: [['', '']] } : t === 'references' ? { type: t, items: [''] } : t === 'image' ? { type: t, key: '' } : { type: t, text: '' };

/** Block editor for detail pages. Each block is validated again on the server, so this is only a convenience. */
export function BlockEditor({ blocks, onChange, scope, error }: { blocks: Blk[]; onChange: (b: Blk[]) => void; scope: string; error?: string }) {
  const set = (i: number, patch: Partial<Blk>) => onChange(blocks.map((b, j) => (j === i ? { ...b, ...patch } : b)));
  const move = (i: number, d: number) => { const n = [...blocks], j = i + d; if (j < 0 || j >= n.length) return; [n[i], n[j]] = [n[j], n[i]]; onChange(n); };
  return (<div className="adm-blocks">
    {blocks.length === 0 && <p className="muted">No extra content yet. Add blocks below.</p>}
    {blocks.map((b, i) => (<div className="adm-block" key={i}>
      <div className="adm-block-h"><b>{LABEL[b.type] || b.type}</b><span className="adm-acts">
        <button type="button" className="adm-ib" aria-label={`Move block ${i + 1} up`} disabled={i === 0} onClick={() => move(i, -1)}>↑</button>
        <button type="button" className="adm-ib" aria-label={`Move block ${i + 1} down`} disabled={i === blocks.length - 1} onClick={() => move(i, 1)}>↓</button>
        <button type="button" className="adm-ib" aria-label={`Delete block ${i + 1}`} onClick={() => onChange(blocks.filter((_, j) => j !== i))}>Delete</button></span></div>
      <Body b={b} i={i} set={set} scope={scope} /></div>))}
    <div className="adm-block-add" role="group" aria-label="Add a block">{Object.keys(LABEL).map(t => <button key={t} type="button" className="btn btn-o" onClick={() => onChange([...blocks, blank(t)])}>+ {LABEL[t]}</button>)}</div>
    {error && <small className="adm-err" role="alert">{error}</small>}</div>);
}

function Body({ b, i, set, scope }: { b: Blk; i: number; set: (i: number, p: Partial<Blk>) => void; scope: string }) {
  const s = (k: string) => (b[k] as string) ?? '';
  switch (b.type) {
    case 'heading': return (<div className="adm-cols"><Field label="Text"><input value={s('text')} onChange={e => set(i, { text: e.target.value })} /></Field>
      <Field label="Level"><select value={String(b.level ?? 2)} onChange={e => set(i, { level: Number(e.target.value) })}><option value="2">Section heading</option><option value="3">Sub-heading</option></select></Field></div>);
    case 'paragraph': return <Field label="Text"><textarea rows={5} value={s('text')} onChange={e => set(i, { text: e.target.value })} /></Field>;
    case 'quote': return (<div className="adm-cols"><Field label="Quote"><textarea rows={3} value={s('text')} onChange={e => set(i, { text: e.target.value })} /></Field><Field label="Source (optional)"><input value={s('cite')} onChange={e => set(i, { cite: e.target.value })} /></Field></div>);
    case 'list': return (<><label className="adm-check"><input type="checkbox" checked={b.ordered === true} onChange={e => set(i, { ordered: e.target.checked })} />Numbered list</label><StringList label="Items" items={(b.items as string[]) || []} onChange={v => set(i, { items: v })} /></>);
    case 'references': return <StringList label="References" items={(b.items as string[]) || []} onChange={v => set(i, { items: v })} />;
    case 'image': return (<><ImageField label="Image URL" value={s('key') || null} onChange={v => set(i, { key: v ?? '' })} />
      <div className="adm-cols"><Field label="Description for screen readers"><input value={s('alt')} onChange={e => set(i, { alt: e.target.value })} /></Field><Field label="Caption (optional)"><input value={s('caption')} onChange={e => set(i, { caption: e.target.value })} /></Field></div></>);
    case 'gallery': { const imgs = (b.images as { key: string; alt?: string; caption?: string }[]) || [];
      const upd = (j: number, p: object) => set(i, { images: imgs.map((x, k) => (k === j ? { ...x, ...p } : x)) });
      return (<div className="adm-gal">{imgs.map((im, j) => (<div className="adm-gal-i" key={j}><ImageField label={`Image ${j + 1} URL`} value={im.key || null} onChange={v => upd(j, { key: v ?? '' })} />
        <Field label="Caption"><input value={im.caption ?? ''} onChange={e => upd(j, { caption: e.target.value })} /></Field><button type="button" className="adm-ib" onClick={() => set(i, { images: imgs.filter((_, k) => k !== j) })}>Remove image</button></div>))}
        {imgs.length < 12 && <button type="button" className="btn btn-o" onClick={() => set(i, { images: [...imgs, { key: '' }] })}>Add image</button>}</div>); }
    case 'table': { const head = (b.head as string[]) || [], rows = (b.rows as string[][]) || [], cols = Math.max(head.length, ...rows.map(r => r.length), 1);
      const pad = (r: string[]) => Array.from({ length: cols }, (_, k) => r[k] ?? '');
      const setCell = (r: number, c: number, v: string) => set(i, { rows: rows.map((row, x) => (x === r ? pad(row).map((cell, y) => (y === c ? v : cell)) : row)) });
      return (<div className="adm-table-ed"><table><thead><tr>{pad(head).map((h, c) => <th key={c}><input aria-label={`Column ${c + 1} heading`} value={h} onChange={e => set(i, { head: pad(head).map((x, y) => (y === c ? e.target.value : x)) })} /></th>)}</tr></thead>
        <tbody>{rows.map((r, ri) => <tr key={ri}>{pad(r).map((cell, c) => <td key={c}><input aria-label={`Row ${ri + 1}, column ${c + 1}`} value={cell} onChange={e => setCell(ri, c, e.target.value)} /></td>)}</tr>)}</tbody></table>
        <div className="adm-acts" style={{ justifyContent: 'flex-start' }}>
          <button type="button" className="adm-ib" onClick={() => set(i, { rows: [...rows, Array(cols).fill('')] })}>Add row</button>
          <button type="button" className="adm-ib" disabled={rows.length <= 1} onClick={() => set(i, { rows: rows.slice(0, -1) })}>Remove last row</button>
          <button type="button" className="adm-ib" disabled={cols >= 8} onClick={() => set(i, { head: [...pad(head), ''], rows: rows.map(r => [...pad(r), '']) })}>Add column</button>
          <button type="button" className="adm-ib" disabled={cols <= 1} onClick={() => set(i, { head: pad(head).slice(0, -1), rows: rows.map(r => pad(r).slice(0, -1)) })}>Remove last column</button></div></div>); }
    default: return null;
  }
}
