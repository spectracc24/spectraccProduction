import { adminRoute } from '@/lib/admin-api';
import { json } from '@/lib/auth';
import { intList, oneOf, HttpError } from '@/lib/validate';
export const dynamic = 'force-dynamic';
// Body: { grp, ids: [...] }  ids must be exactly the members of that group, in the new order.
export const POST = adminRoute(async ({ db, body, log }) => {
  const grp = oneOf(body, 'grp', ['management', 'expert'] as const), ids = intList(body, 'ids', 200);
  const have = (await db.prepare('SELECT id FROM team_members WHERE grp=?').bind(grp).all<{ id: number }>()).results.map(r => r.id).sort((a, b) => a - b);
  if (JSON.stringify([...ids].sort((a, b) => a - b)) !== JSON.stringify(have)) throw new HttpError(400, 'The list is out of date. Reload and try again.', 'ids');
  await db.batch(ids.map((id, i) => db.prepare('UPDATE team_members SET sort_order=? WHERE id=? AND grp=?').bind((i + 1) * 10, id, grp)));
  await log('team_reorder', grp); return json({ ok: true });
});
