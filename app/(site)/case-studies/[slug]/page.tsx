import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getCase } from '@/lib/db';
import { gate, pageLive } from '@/lib/guard';
import { Icon } from '@/components/Icon';
import { Figure } from '@/components/Figure';
import { SmartImg } from '@/components/SmartImg';
import { Badges, Files, LinkButtons } from '@/components/Collection';
import { BlockRenderer } from '@/components/BlockRenderer';
export const dynamic = 'force-dynamic';
type P = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  if (!(await pageLive('case-studies'))) return { title: 'Case Studies', robots: { index: false } };
  const c = await getCase((await params).slug); if (!c) return { title: 'Case study not found', robots: { index: false } };
  return { title: c.item.title, description: c.row.context.slice(0, 160), openGraph: { title: c.item.title, images: c.item.image ? [c.item.image] : undefined } };
}
export default async function CaseDetail({ params }: P) {
  const blocked = await gate('case-studies', 'Case Studies'); if (blocked) return blocked;
  const c = await getCase((await params).slug); if (!c) notFound();
  const { item: it } = c, s = it.story!;
  return (<main className="view"><div className="wrap">
    <div className="dt-head"><Link className="dt-back" href="/case-studies"><Icon n="arrow" />All case studies</Link>
      <Badges it={it} kicker /><h1>{it.title}</h1>{it.meta.length > 0 && <p className="it-meta">{it.meta.join(' · ')}</p>}</div>
    <div className="dt"><article className="dt-main">
      {(it.image || it.feature) && <div className="dt-media">{it.image ? <><SmartImg src={it.image} alt={it.title} />{it.caption && <p className="fig-cap">{it.caption}</p>}</> : <Figure feature={it.feature!} full caption={it.caption} />}</div>}
      <h2 className="dt-h2">Context</h2><p>{s.context}</p>
      <h2 className="dt-h2">Approach</h2><ul className="ticks">{s.approach.map((a, i) => <li key={i}><Icon n="check" /><span>{a}</span></li>)}</ul>
      <h2 className="dt-h2">Outcome</h2><p>{s.outcome}</p>
      <BlockRenderer blocks={c.blocks} />
      {it.tags.length > 0 && <div className="tags" style={{ marginTop: 16 }}>{it.tags.map(t => <span key={t} className="tag">{t}</span>)}</div>}
    </article>
    {(it.files.length > 0 || it.links.some(l => l.url)) && <aside className="dt-aside"><h2>Resources</h2>
      <Files files={it.files} soon={it.soon} big />{!it.soon && <div className="it-act"><LinkButtons it={it} /></div>}</aside>}
    </div></div></main>);
}
