import type { Metadata } from 'next';
import { PageHead } from '@/components/PageHead';
import { Collection } from '@/components/Collection';
import { listCases, getListConfig } from '@/lib/db';
import { gate } from '@/lib/guard';
export const metadata: Metadata = { title: 'Case Studies', description: 'Context, approach, and outcomes behind selected projects and collaborations.' };
export const dynamic = 'force-dynamic';
export default async function CasesPage() {
  const blocked = await gate('case-studies', 'Case Studies'); if (blocked) return blocked;
  const [items, cfg] = await Promise.all([listCases(), getListConfig('cases')]);
  return (<main className="view">
    <PageHead title="Case Studies" current="case-studies" lead="Explore the context, approach, and outcomes behind selected projects and collaborations." />
    <section className="sec"><div className="wrap"><Collection items={items} cfg={cfg} noun="case studies" /></div></section></main>);
}
