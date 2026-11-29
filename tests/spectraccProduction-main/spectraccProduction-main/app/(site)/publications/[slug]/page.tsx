import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getPublication } from '@/lib/db';
import { gate, pageLive } from '@/lib/guard';
import { Icon } from '@/components/Icon';
import { Figure } from '@/components/Figure';
import { SmartImg } from '@/components/SmartImg';
import { Badges, Files, LinkButtons } from '@/components/Collection';
import { BlockRenderer } from '@/components/BlockRenderer';
export const dynamic = 'force-dynamic';
type P = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  if (!(await pageLive('publications'))) return { title: 'Publications', robots: { index: false } };
  const p = await getPublication((await params).slug); if (!p) return { title: 'Publication not found', robots: { index: false } };
  const r = p.row;
  return { title: r.title, description: r.summary?.slice(0, 160), authors: r.authors ? [{ name: r.authors }] : undefined,
    openGraph: { type: 'article', title: r.title, description: r.summary ?? undefined, publishedTime: r.date ?? undefined, images: p.item.image ? [p.item.image] : undefined } };
}
export default async function PublicationDetail({ params }: P) {
  const blocked = await gate('publications', 'Publications'); if (blocked) return blocked;
  const p = await getPublication((await params).slug); if (!p) notFound();
  const { item: it, row } = p;
  const blocks = p.blocks.length ? p.blocks : (row.summary ? [{ type: 'paragraph' as const, text: row.summary }] : []);
  const hasSide = it.files.length > 0 || it.links.some(l => l.url) || !!row.citation;
  return (<main className="view"><div className="wrap">
    <div className="dt-head"><Link className="dt-back" href="/publications"><Icon n="arrow" />All publications</Link>
      <Badges it={it} kicker /><h1>{it.title}</h1>{it.meta.length > 0 && <p className="it-meta">{it.meta.join(' · ')}</p>}</div>
    <div className="dt"><article className="dt-main">
      {(it.image || it.feature) && <div className="dt-media">{it.image ? <SmartImg src={it.image} alt={it.title} /> : <Figure feature={it.feature!} full />}</div>}
      <BlockRenderer blocks={blocks} />
      {row.citation && <div className="cite"><small>Cite as</small><p>{row.citation}</p></div>}
      {it.tags.length > 0 && <div className="tags" style={{ marginTop: 16 }}>{it.tags.map(t => <span key={t} className="tag">{t}</span>)}</div>}
    </article>
    {hasSide && (it.files.length > 0 || it.links.some(l => l.url)) && <aside className="dt-aside"><h2>Downloads and links</h2>
      <Files files={it.files} soon={it.soon} big />{!it.soon && <div className="it-act"><LinkButtons it={it} /></div>}</aside>}
    </div></div></main>);
}
