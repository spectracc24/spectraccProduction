import { adminRoute } from '@/lib/admin-api';
import { json } from '@/lib/auth';
import { parseMember, createMember } from '@/lib/admin/team';
export const dynamic = 'force-dynamic';
export const GET = adminRoute(async ({ db }) => {
  const [m, md] = await db.batch([db.prepare('SELECT * FROM team_members ORDER BY grp,sort_order'), db.prepare('SELECT member_id,discipline_id FROM member_disciplines')]);
  const by = new Map<number, number[]>(); for (const r of md.results as { member_id: number; discipline_id: number }[]) by.set(r.member_id, [...(by.get(r.member_id) ?? []), r.discipline_id]);
  return json({ members: (m.results as { id: number }[]).map(x => ({ ...x, discipline_ids: by.get(x.id) ?? [] })) });
});
export const POST = adminRoute(async ({ db, body, log }) => {
  const m = await parseMember(body, db), r = await createMember(db, m);
  await log('team_create', `${r.id} ${m.publish_state}`); return json(r, 201);
});
