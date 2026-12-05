import { adminRoute } from '@/lib/admin-api';
import { json } from '@/lib/auth';
import { parseMember, updateMember } from '@/lib/admin/team';
import { idParam, oneOf, HttpError } from '@/lib/validate';
export const dynamic = 'force-dynamic';
type P = { id: string };
export const GET = adminRoute<P>(async ({ db, params }) => {
  const id = idParam(params.id), m = await db.prepare('SELECT * FROM team_members WHERE id=?').bind(id).first(); if (!m) throw new HttpError(404, 'Not found.');
  const d = await db.prepare('SELECT discipline_id FROM member_disciplines WHERE member_id=?').bind(id).all<{ discipline_id: number }>();
  return json({ ...m, discipline_ids: d.results.map(x => x.discipline_id) });
});
export const PUT = adminRoute<P>(async ({ db, params, body, log }) => {
  const id = idParam(params.id); if (!(await updateMember(db, id, await parseMember(body, db)))) throw new HttpError(404, 'Not found.');
  await log('team_update', String(id)); return json({ ok: true });
});
// PATCH: publish / unpublish without resending the whole profile
export const PATCH = adminRoute<P>(async ({ db, params, body, log }) => {
  const id = idParam(params.id), state = oneOf(body, 'publish_state', ['draft', 'published'] as const);
  const r = await db.prepare("UPDATE team_members SET publish_state=?,updated_at=datetime('now') WHERE id=?").bind(state, id).run(); if (!r.meta.changes) throw new HttpError(404, 'Not found.');
  await log('team_' + (state === 'published' ? 'publish' : 'unpublish'), String(id)); return json({ ok: true, publish_state: state });
});
export const DELETE = adminRoute<P>(async ({ db, params, log }) => {
  const id = idParam(params.id); const r = await db.prepare('DELETE FROM team_members WHERE id=?').bind(id).run(); if (!r.meta.changes) throw new HttpError(404, 'Not found.');
  await log('team_delete', String(id)); return json({ ok: true });
});
