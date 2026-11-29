import { getEnv } from '@/lib/auth';
import { ContentList, type CRow } from '@/components/admin/ContentList';
export const dynamic = 'force-dynamic';
export default async function CasesAdmin() {
  const { DB } = await getEnv();
  const r = (await DB.prepare('SELECT id,title,pillar,client,display_status,is_sample,publish_state FROM case_studies ORDER BY sort_order').all<{ id: number; title: string; pillar: string; client: string | null; display_status: string | null; is_sample: number; publish_state: 'draft' | 'published' }>()).results;
  const rows: CRow[] = r.map(c => ({ id: c.id, title: c.title, sub: [c.pillar, c.client].filter(Boolean).join(' · '), state: c.publish_state, badges: [...(c.is_sample ? ['Sample'] : []), ...(c.display_status === 'soon' ? ['Coming soon'] : [])] }));
  return (<main><h1>Case studies</h1><p className="muted">Each case tells a story in three parts: context, approach, outcome. Published case studies appear in full on the list and have their own page.</p><ContentList base="cases" noun="case studies" rows={rows} addLabel="Add case study" /></main>);
}
