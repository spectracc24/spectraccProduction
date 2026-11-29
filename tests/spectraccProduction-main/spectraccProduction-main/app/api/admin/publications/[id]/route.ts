import { adminRoute } from '@/lib/admin-api';
import { json } from '@/lib/auth';
import { parsePublication, updatePublication } from '@/lib/admin/publications';
import { publishHandler, deleteHandler } from '@/lib/admin/crud';
import { idParam, HttpError } from '@/lib/validate';
export const dynamic = 'force-dynamic';
type P = { id: string };
export const GET = adminRoute<P>(async ({ db, params }) => { const p = await db.prepare('SELECT * FROM publications WHERE id=?').bind(idParam(params.id)).first(); if (!p) throw new HttpError(404, 'Not found.'); return json(p); });
export const PUT = adminRoute<P>(async ({ db, params, body, log }) => {
  const id = idParam(params.id); if (!(await updatePublication(db, id, await parsePublication(body, db, id)))) throw new HttpError(404, 'Not found.');
  await log('publication_update', String(id)); return json({ ok: true });
});
export const PATCH = publishHandler('publications', 'publication');
export const DELETE = deleteHandler('publications', 'publication');
