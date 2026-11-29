import { adminRoute } from '@/lib/admin-api';
import { json } from '@/lib/auth';
import { intList, HttpError } from '@/lib/validate';
export const dynamic = 'force-dynamic';
export const POST = adminRoute(async ({ db, body, log }) => {
  const ids = intList(body, 'ids', 100), have = (await db.prepare('SELECT id FROM disciplines').all<{ id: number }>()).results.map(r => r.id).sort((a, b) => a - b);
  if (JSON.stringify([...ids].sort((a, b) => a - b)) !== JSON.stringify(have)) throw new HttpError(400, 'The list is out of date. Reload and try again.', 'ids');
  await db.batch(ids.map((id, i) => db.prepare('UPDATE disciplines SET sort_order=? WHERE id=?').bind((i + 1) * 10, id)));
  await log('discipline_reorder'); return json({ ok: true });
});
