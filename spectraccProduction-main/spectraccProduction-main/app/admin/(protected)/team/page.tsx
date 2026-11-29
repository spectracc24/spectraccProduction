import { getEnv } from '@/lib/auth';
import { TeamList, type Row } from '@/components/admin/TeamList';
export const dynamic = 'force-dynamic';
export default async function TeamAdmin() {
  const { DB } = await getEnv();
  const [m, md] = await DB.batch([DB.prepare('SELECT id,name,role,grp,publish_state,is_placeholder FROM team_members ORDER BY sort_order'), DB.prepare('SELECT md.member_id,d.name FROM member_disciplines md JOIN disciplines d ON d.id=md.discipline_id ORDER BY d.sort_order')]);
  const by = new Map<number, string[]>(); for (const r of md.results as { member_id: number; name: string }[]) by.set(r.member_id, [...(by.get(r.member_id) ?? []), r.name]);
  const rows = (m.results as Omit<Row, 'disciplines'>[]).map(x => ({ ...x, disciplines: by.get(x.id) ?? [] }));
  return (<main><h1>Team</h1><p className="muted">Published profiles appear on the About page. Drafts and placeholders stay private.</p>
    <TeamList management={rows.filter(r => r.grp === 'management')} experts={rows.filter(r => r.grp === 'expert')} /></main>);
}
