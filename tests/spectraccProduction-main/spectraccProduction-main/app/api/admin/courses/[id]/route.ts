import { adminRoute } from '@/lib/admin-api';
import { json } from '@/lib/auth';
import { parseCourse, updateCourse } from '@/lib/admin/courses';
import { publishHandler, deleteHandler } from '@/lib/admin/crud';
import { idParam, HttpError } from '@/lib/validate';
export const dynamic = 'force-dynamic';
type P = { id: string };
export const GET = adminRoute<P>(async ({ db, params }) => { const c = await db.prepare('SELECT * FROM courses WHERE id=?').bind(idParam(params.id)).first(); if (!c) throw new HttpError(404, 'Not found.'); return json(c); });
export const PUT = adminRoute<P>(async ({ db, params, body, log }) => {
  const id = idParam(params.id); if (!(await updateCourse(db, id, await parseCourse(body, db, id)))) throw new HttpError(404, 'Not found.');
  await log('course_update', String(id)); return json({ ok: true });
});
export const PATCH = publishHandler('courses', 'course');
export const DELETE = deleteHandler('courses', 'course');
