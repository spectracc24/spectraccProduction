import { adminRoute } from '@/lib/admin-api';
import { json } from '@/lib/auth';
import { parseCase, updateCase } from '@/lib/admin/cases';
import { publishHandler, deleteHandler } from '@/lib/admin/crud';
import { idParam, HttpError } from '@/lib/validate';
export const dynamic = 'force-dynamic';
type P = { id: string };
export const GET = adminRoute<P>(async ({ db, params }) => { const c = await db.prepare('SELECT * FROM case_studies WHERE id=?').bind(idParam(params.id)).first(); if (!c) throw new HttpError(404, 'Not found.'); return json(c); });
export const PUT = adminRoute<P>(async ({ db, params, body, log }) => {
  const id = idParam(params.id); if (!(await updateCase(db, id, await parseCase(body, db, id)))) throw new HttpError(404, 'Not found.');
  await log('case_update', String(id)); return json({ ok: true });
});
export const PATCH = publishHandler('case_studies', 'case');
export const DELETE = deleteHandler('case_studies', 'case');
