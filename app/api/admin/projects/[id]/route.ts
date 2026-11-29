import { adminRoute } from '@/lib/admin-api';
import { json } from '@/lib/auth';
import { parseProject, updateProject } from '@/lib/admin/projects';
import { publishHandler, deleteHandler } from '@/lib/admin/crud';
import { idParam, HttpError } from '@/lib/validate';
export const dynamic = 'force-dynamic';
type P = { id: string };
export const GET = adminRoute<P>(async ({ db, params }) => { const p = await db.prepare('SELECT * FROM projects WHERE id=?').bind(idParam(params.id)).first(); if (!p) throw new HttpError(404, 'Not found.'); return json(p); });
export const PUT = adminRoute<P>(async ({ db, params, body, log }) => {
  const id = idParam(params.id); if (!(await updateProject(db, id, await parseProject(body, db, id)))) throw new HttpError(404, 'Not found.');
  await log('project_update', String(id)); return json({ ok: true });
});
export const PATCH = publishHandler('projects', 'project');
export const DELETE = deleteHandler('projects', 'project');
