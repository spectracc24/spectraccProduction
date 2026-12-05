import { adminRoute } from '@/lib/admin-api';
import { json } from '@/lib/auth';
import { str, idParam, HttpError } from '@/lib/validate';
export const dynamic = 'force-dynamic';
type P = { id: string };
export const PUT = adminRoute<P>(async ({ db, params, body, log }) => {
  const id = idParam(params.id), name = str(body, 'name', { max: 80, required: true })!, description = str(body, 'description', { max: 600 });
  if (await db.prepare('SELECT 1 FROM disciplines WHERE lower(name)=lower(?) AND id<>?').bind(name, id).first()) throw new HttpError(409, 'A discipline with this name already exists.', 'name');
  const r = await db.prepare('UPDATE disciplines SET name=?,description=? WHERE id=?').bind(name, description, id).run(); if (!r.meta.changes) throw new HttpError(404, 'Not found.');
  await log('discipline_update', String(id)); return json({ ok: true });
});
export const DELETE = adminRoute<P>(async ({ db, params, log }) => {
  const id = idParam(params.id); const r = await db.prepare('DELETE FROM disciplines WHERE id=?').bind(id).run(); if (!r.meta.changes) throw new HttpError(404, 'Not found.');
  await log('discipline_delete', String(id)); return json({ ok: true });   // member_disciplines rows go with it (ON DELETE CASCADE)
});
