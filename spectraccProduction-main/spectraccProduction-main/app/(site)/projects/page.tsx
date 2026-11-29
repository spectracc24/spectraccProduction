import type { Metadata } from 'next';
import { PageHead } from '@/components/PageHead';
import { Collection } from '@/components/Collection';
import { listProjects, getListConfig } from '@/lib/db';
import { gate } from '@/lib/guard';
export const metadata: Metadata = { title: 'Projects', description: 'A working portfolio of our work across three practice areas.' };
export const dynamic = 'force-dynamic';
export default async function ProjectsPage() {
  const blocked = await gate('projects', 'Projects'); if (blocked) return blocked;
  const [items, cfg] = await Promise.all([listProjects(), getListConfig('projects')]);
  return (<main className="view">
    <PageHead title="Projects" current="projects" rings={[[200,135],[150,100],[100,64],[50,28]]} lead="A working portfolio of our work across three practice areas. Filter by service or search by topic." />
    <section className="sec"><div className="wrap"><Collection items={items} cfg={cfg} noun="projects" /></div></section></main>);
}
