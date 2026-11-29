import { adminRoute } from '../admin-api';
import { json } from '../auth';
import { idParam, oneOf, intList, HttpError } from '../validate';

// Shared handlers for modules that have publish_state + sort_order (courses, projects, case studies, publications).
// `table` is always a literal from our own code, never from the request.
export const publishHandler = (table: string, name: string) => adminRoute<{ id: string }>(async ({ db, params, body, log }) => {
  const id = idParam(params.id), state = oneOf(body, 'publish_state', ['draft', 'published'] as const);
  const r = await db.prepare(`UPDATE ${table} SET publish_state=?,updated_at=datetime('now') WHERE id=?`).bind(state, id).run(); if (!r.meta.changes) throw new HttpError(404, 'Not found.');
  await log(`${name}_${state === 'published' ? 'publish' : 'unpublish'}`, String(id)); return json({ ok: true, publish_state: state });
});
export const deleteHandler = (table: string, name: string) => adminRoute<{ id: string }>(async ({ db, params, log }) => {
  const id = idParam(params.id), r = await db.prepare(`DELETE FROM ${table} WHERE id=?`).bind(id).run(); if (!r.meta.changes) throw new HttpError(404, 'Not found.');
  await log(`${name}_delete`, String(id)); return json({ ok: true });
});
export const reorderHandler = (table: string, name: string) => adminRoute(async ({ db, body, log }) => {
  const ids = intList(body, 'ids', 500), have = (await db.prepare(`SELECT id FROM ${table}`).all<{ id: number }>()).results.map(r => r.id).sort((a, b) => a - b);
  if (JSON.stringify([...ids].sort((a, b) => a - b)) !== JSON.stringify(have)) throw new HttpError(400, 'The list is out of date. Reload and try again.', 'ids');
  await db.batch(ids.map((id, i) => db.prepare(`UPDATE ${table} SET sort_order=? WHERE id=?`).bind((i + 1) * 10, id)));
  await log(`${name}_reorder`); return json({ ok: true });
});
