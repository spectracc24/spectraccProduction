import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getProject } from '@/lib/db';
import { gate, pageLive } from '@/lib/guard';
import { Icon } from '@/components/Icon';
import { Figure } from '@/components/Figure';
import { SmartImg } from '@/components/SmartImg';
import { Badges, Files, LinkButtons } from '@/components/Collection';
import { BlockRenderer } from '@/components/BlockRenderer';
export const dynamic = 'force-dynamic';
type P = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  if (!(await pageLive('projects'))) return { title: 'Projects', robots: { index: false } };
  const p = await getProject((await params).slug); if (!p) return { title: 'Project not found', robots: { index: false } };
  return { title: p.item.title, description: p.item.summary?.slice(0, 160), openGraph: { title: p.item.title, description: p.item.summary ?? undefined, images: p.item.image ? [p.item.image] : undefined } };
}
export default async function ProjectDetail({ params }: P) {
  const blocked = await gate('projects', 'Projects'); if (blocked) return blocked;
  const p = await getProject((await params).slug); if (!p) notFound();
  const { item: it, row } = p;
  const rows = [['Partner', row.client], ['Location', row.location], ['Year', row.year], ['Practice area', row.area], ['Outputs', p.deliverables.join(', ')]].filter(r => r[1]);
  return (<main className="view"><div className="wrap">
    <div className="dt-head"><Link className="dt-back" href="/projects"><Icon n="arrow" />All projects</Link>
      <Badges it={it} kicker /><h1>{it.title}</h1></div>
    <div className="dt"><article className="dt-main">
      {(it.image || it.feature) && <div className="dt-media">{it.image ? <><SmartImg src={it.image} alt={it.title} />{it.caption && <p className="fig-cap">{it.caption}</p>}</> : <Figure feature={it.feature!} full caption={it.caption} />}</div>}
      {it.summary && <p>{it.summary}</p>}
      <BlockRenderer blocks={p.blocks} />
      {it.tags.length > 0 && <div className="tags" style={{ marginTop: 16 }}>{it.tags.map(t => <span key={t} className="tag">{t}</span>)}</div>}
    </article>
    <aside className="dt-aside"><h2>Project details</h2>
      {rows.length > 0 && <dl className="dl-grid">{rows.map(r => <div key={r[0]} style={{ display: 'contents' }}><dt>{r[0]}</dt><dd>{r[1]}</dd></div>)}</dl>}
      <Files files={it.files} soon={it.soon} big />
      {!it.soon && it.links.some(l => l.url) && <div className="it-act"><LinkButtons it={it} /></div>}
    </aside></div></div></main>);
}
