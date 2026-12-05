import { getEnv } from '@/lib/auth';
import { ContentList, type CRow } from '@/components/admin/ContentList';
export const dynamic = 'force-dynamic';
export default async function ProjectsAdmin() {
  const { DB } = await getEnv();
  const r = (await DB.prepare('SELECT id,title,pillar,year,display_status,is_sample,publish_state FROM projects ORDER BY sort_order').all<{ id: number; title: string; pillar: string; year: string | null; display_status: string | null; is_sample: number; publish_state: 'draft' | 'published' }>()).results;
  const rows: CRow[] = r.map(p => ({ id: p.id, title: p.title, sub: [p.pillar, p.year].filter(Boolean).join(' · '), state: p.publish_state, badges: [...(p.is_sample ? ['Sample'] : []), ...(p.display_status === 'soon' ? ['Coming soon'] : [])] }));
  return (<main><h1>Projects</h1><p className="muted">Each published project has its own page. Sample entries and "Coming soon" items stay visible in the list but follow the rules you set on each.</p><ContentList base="projects" noun="projects" rows={rows} addLabel="Add project" /></main>);
}
