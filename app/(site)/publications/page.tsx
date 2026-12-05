import type { Metadata } from 'next';
import { PageHead } from '@/components/PageHead';
import { Collection } from '@/components/Collection';
import { listPublications, getListConfig } from '@/lib/db';
import { gate } from '@/lib/guard';
export const metadata: Metadata = { title: 'Publications', description: 'Articles, practical guides, reports, and selected research from our work.' };
export const dynamic = 'force-dynamic';
export default async function PublicationsPage() {
  const blocked = await gate('publications', 'Publications'); if (blocked) return blocked;
  const [items, cfg] = await Promise.all([listPublications(), getListConfig('publications')]);
  return (<main className="view">
    <PageHead title="Publications" eyebrow="Knowledge" subnav={false} rings={[[200,135],[165,110],[130,84],[95,58],[60,32]]} lead="Explore articles, practical guides, reports, and selected research from our work." />
    <section className="sec"><div className="wrap"><Collection items={items} cfg={cfg} noun="publications" /></div></section></main>);
}
