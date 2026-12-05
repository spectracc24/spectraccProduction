import { getEnv } from '@/lib/auth';
import { ContentList, type CRow } from '@/components/admin/ContentList';
export const dynamic = 'force-dynamic';
export default async function PublicationsAdmin() {
  const { DB } = await getEnv();
  const r = (await DB.prepare('SELECT id,title,type,date,featured,display_status,is_sample,publish_state FROM publications ORDER BY sort_order').all<{ id: number; title: string; type: string; date: string | null; featured: number; display_status: string | null; is_sample: number; publish_state: 'draft' | 'published' }>()).results;
  const rows: CRow[] = r.map(p => ({ id: p.id, title: p.title, sub: [p.type, p.date].filter(Boolean).join(' · '), state: p.publish_state, badges: [...(p.featured ? ['Featured'] : []), ...(p.is_sample ? ['Sample'] : []), ...(p.display_status === 'soon' ? ['Coming soon'] : [])] }));
  return (<main><h1>Publications</h1><p className="muted">Articles, guidelines and reports. The public list is sorted by publication date, so the order here does not change it.</p><ContentList base="publications" noun="publications" rows={rows} addLabel="Add publication" /></main>);
}
