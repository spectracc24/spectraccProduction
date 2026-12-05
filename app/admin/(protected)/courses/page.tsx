import { getEnv } from '@/lib/auth';
import { ContentList, type CRow } from '@/components/admin/ContentList';
export const dynamic = 'force-dynamic';
export default async function CoursesAdmin() {
  const { DB } = await getEnv();
  const r = (await DB.prepare('SELECT id,title,category,access_type,access_url,publish_state FROM courses ORDER BY sort_order').all<{ id: number; title: string; category: string; access_type: string; access_url: string | null; publish_state: 'draft' | 'published' }>()).results;
  const rows: CRow[] = r.map(c => ({ id: c.id, title: c.title, sub: `${c.category} · ${c.access_type === 'paid' ? 'Paid' : 'Free'}`, state: c.publish_state, badges: c.access_url ? [] : ['No access link'] }));
  return (<main><h1>Courses</h1><p className="muted">A catalog of external learning resources. Courses are hosted on other platforms; this site does not take payments or host lessons.</p><ContentList base="courses" noun="courses" rows={rows} addLabel="Add course" /></main>);
}
