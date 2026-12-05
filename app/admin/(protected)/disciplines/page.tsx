import { getEnv } from '@/lib/auth';
import { DisciplineManager } from '@/components/admin/DisciplineManager';
export const dynamic = 'force-dynamic';
export default async function DisciplinesAdmin() {
  const { DB } = await getEnv();
  const rows = (await DB.prepare('SELECT d.id,d.name,COALESCE(d.description,\'\') AS description,(SELECT COUNT(*) FROM member_disciplines md WHERE md.discipline_id=d.id) AS members FROM disciplines d ORDER BY d.sort_order').all<{ id: number; name: string; description: string; members: number }>()).results;
  return (<main><h1>Disciplines</h1><p className="muted">These make up the expert network on the About page. Order here is the order around the network.</p><DisciplineManager initial={rows} /></main>);
}
