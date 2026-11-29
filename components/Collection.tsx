'use client';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { Icon } from './Icon';
import { Mark } from './Logo';
import { Figure } from './Figure';
import { SmartImg } from './SmartImg';
import type { Item, ListConfig, FileItem } from '@/lib/types';

const KINDS = ['lc', 'carbon', 'grid'] as const;
const hash = (s: string) => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); };

export function Files({ files, soon, big }: { files: FileItem[]; soon?: boolean; big?: boolean }) {
  if (!files.length) return null;
  return (<div className={`it-files${big ? ' big' : ''}`}>{files.map((f, i) => {
    const meta = [f.format, f.size].filter(Boolean).join(' · '), label = f.label || 'Download';
    if (!f.url || soon) return <span key={i} className="dl is-off" aria-disabled="true"><Icon n="download" /><span>{label}</span><small>Coming soon</small></span>;
    const ext = /^https?:/i.test(f.url);
    return <a key={i} className="dl" href={f.url} {...(ext ? { target: '_blank', rel: 'noopener noreferrer' } : { download: true })}><Icon n="download" /><span>{label}</span>{meta && <small>{meta}</small>}</a>;
  })}</div>);
}
export function Badges({ it, kicker }: { it: Item; kicker: boolean }) {
  if (!(kicker && it.kicker) && !it.sample && !it.soon) return null;
  return (<div className="chips">{kicker && it.kicker && <span className="chip">{it.kicker}</span>}{it.sample && <span className="chip ghost">Sample entry</span>}{it.soon && <span className="soon-b">Coming soon</span>}</div>);
}
export function LinkButtons({ it }: { it: Item }) {
  if (it.soon) return null;
  return <>{it.links.filter(l => l.url).map(l => <a key={l.url} className="it-link" href={l.url} target="_blank" rel="noopener noreferrer">{l.label || 'Open link'}<Icon n="external" /></a>)}</>;
}

function Media({ it, cfg, lead }: { it: Item; cfg: ListConfig; lead?: boolean }) {
  if (cfg.layout === 'compact' || cfg.media === 'none') return null;
  const story = cfg.layout === 'story';
  const img = (cfg.media === 'image' || cfg.media === 'auto') && it.image;
  const feat = (cfg.media === 'feature' || cfg.media === 'auto') && it.feature && !img;
  if (img) return <><SmartImg src={it.image!} alt={it.title} fit={cfg.mediaFit} />{(story || lead) && it.caption && <p className="fig-cap">{it.caption}</p>}</>;
  if (feat) return <Figure feature={it.feature!} full={story || lead} caption={it.caption} />;
  if (cfg.placeholder === 'logo') return <div className="imgw ph-logo"><Mark /></div>;
  if (cfg.placeholder === 'generated') { const hs = hash(it.id); return <Figure feature={{ kind: KINDS[hs % 3], seed: hs % 40 + 1 }} full={story} />; }
  return null;
}

function Card({ it, cfg, lead }: { it: Item; cfg: ListConfig; lead?: boolean }) {
  const story = cfg.layout === 'story', has = (b: string) => cfg.show.includes(b), opens = !it.soon && !story;
  const T = story ? 'h2' : 'h3';
  const body = (<>
    <Badges it={it} kicker={has('kicker')} />
    {has('title') && <T className="it-t">{it.title}</T>}
    {has('meta') && it.meta.length > 0 && <p className="it-meta">{it.meta.join(' · ')}</p>}
    {story && it.story ? (<div className="it-story">
      <h3 className="it-h">Context</h3><p>{it.story.context}</p>
      <h3 className="it-h">Approach</h3><ul className="ticks">{it.story.approach.map((a, i) => <li key={i}><Icon n="check" /><span>{a}</span></li>)}</ul>
      <h3 className="it-h">Outcome</h3><p>{it.story.outcome}</p></div>)
      : has('summary') && it.summary && <p className="it-sum">{it.summary}</p>}
    {has('tags') && it.tags.length > 0 && <div className="tags">{it.tags.slice(0, story ? 9 : 4).map(t => <span key={t} className="tag">{t}</span>)}</div>}
    {has('files') && <Files files={it.files} soon={it.soon} />}
    {has('actions') && story && !it.soon && <div className="it-act"><Link className="it-link" href={it.href}>Open case study<Icon n="chev" /></Link><LinkButtons it={it} /></div>}
    {has('actions') && !story && (opens || (!it.soon && it.links.some(l => l.url))) && <div className="it-act">{opens && <span className="it-more">Details<Icon n="chev" /></span>}<LinkButtons it={it} /></div>}
  </>);
  if (story) return (<article className="item story" id={it.id}><div className="story-tx">{body}</div><div className="story-media"><Media it={it} cfg={cfg} lead /></div></article>);
  const med = <Media it={it} cfg={cfg} lead={lead} />;
  return (<article className={`item${lead ? ' is-lead' : ''}${opens ? ' is-click' : ''}${it.soon ? ' is-soon' : ''}`} data-id={it.id}>
    {opens && <Link className="it-hit" href={it.href} aria-label={`Open details: ${it.title}`} />}
    {med && <div className="item-media">{med}</div>}<div className="item-body">{body}</div></article>);
}

export function Collection({ items, cfg, noun }: { items: Item[]; cfg: ListConfig; noun: string }) {
  const [f, setF] = useState('All'), [q, setQ] = useState(''), [n, setN] = useState(cfg.pageSize > 0 ? cfg.pageSize : 1e9);
  const keys = useMemo(() => Array.from(new Set(items.map(i => i.filterKey).filter(Boolean) as string[])), [items]);
  const reset = () => setN(cfg.pageSize > 0 ? cfg.pageSize : 1e9);
  const all = useMemo(() => {
    const ql = q.trim().toLowerCase();
    const a = items.filter(it => (f === 'All' || it.filterKey === f) && (!ql || it.searchText.includes(ql)));
    if (cfg.sort === 'date-desc') a.sort((x, y) => String(y.sortDate || '').localeCompare(String(x.sortDate || '')));
    else if (cfg.sort === 'date-asc') a.sort((x, y) => String(x.sortDate || '').localeCompare(String(y.sortDate || '')));
    else if (cfg.sort === 'title') a.sort((x, y) => x.title.localeCompare(y.title));
    return a;
  }, [items, f, q, cfg.sort]);
  const vis = all.slice(0, n);
  const lead = cfg.layout === 'featured' && vis.length ? Math.max(0, vis.findIndex(v => v.featured)) : -1;
  const ordered = lead >= 0 ? [vis[lead], ...vis.filter((_, j) => j !== lead)] : vis;
  const showTb = (cfg.filters && keys.length > 1) || cfg.search;
  const count = !all.length ? '' : cfg.pageSize > 0 ? `Showing ${vis.length} of ${all.length} ${noun}` : `${all.length} ${all.length === 1 ? noun.replace(/s$/, '') : noun}`;

  if (!items.length) return <div className="col-empty"><p>No {noun} have been published yet.</p></div>;
  return (<div>
    {cfg.sampleNote && <p className="note">{cfg.sampleNote}</p>}
    {showTb && (<div className="toolbar">
      {cfg.filters && keys.length > 1 ? (<div className="filters" style={{ margin: 0 }} role="group" aria-label={`Filter ${noun}`}>
        {['All', ...keys].map(x => <button key={x} className="fbtn" type="button" aria-pressed={x === f} onClick={() => { setF(x); reset(); }}>{x}</button>)}</div>) : <span />}
      {cfg.search && <label className="search"><Icon n="search" /><input type="search" placeholder={`Search ${noun}`} aria-label={`Search ${noun}`} value={q} onChange={e => { setQ(e.target.value); reset(); }} /></label>}
    </div>)}
    {all.length > 0 && <div className={`col col-${cfg.layout}`} style={{ ['--cols' as string]: cfg.columns, ['--ratio' as string]: cfg.mediaRatio, ['--lines' as string]: cfg.summaryLines || 0 }}>
      {ordered.map((it, i) => <Card key={it.id} it={it} cfg={cfg} lead={lead >= 0 && i === 0} />)}</div>}
    <div className="col-foot"><p className="muted col-count" aria-live="polite">{count}</p>
      {all.length > vis.length && <button className="btn btn-o col-more" type="button" onClick={() => setN(n + cfg.pageSize)}>Show more</button>}</div>
    {!all.length && <div className="col-empty"><p>Nothing matches this filter.</p><button className="btn btn-o" type="button" onClick={() => { setF('All'); setQ(''); reset(); }}>Clear filters</button></div>}
  </div>);
}
