import { adminRoute } from '@/lib/admin-api';
import { json } from '@/lib/auth';
import { HttpError, idParam, oneOf } from '@/lib/validate';
export const dynamic = 'force-dynamic';
type P = { id: string };

/** Moderation: { status: 'published' | 'hidden' } shows/hides one review; { blocked: true|false } blocks/unblocks the person who wrote it. */
export const PATCH = adminRoute<P>(async ({ db, params, body, log }) => {
  const id = idParam(params.id);
  const rv = await db.prepare('SELECT id,reviewer_id FROM course_reviews WHERE id=?').bind(id).first<{ id: number; reviewer_id: number }>();
  if (!rv) throw new HttpError(404, 'Not found.');
  if ('status' in body) {
    const status = oneOf(body, 'status', ['published', 'hidden'] as const);
    await db.prepare('UPDATE course_reviews SET status=? WHERE id=?').bind(status, id).run();
    await log('review_' + status, String(id));
    return json({ ok: true });
  }
  if (typeof body.blocked === 'boolean') {
    if (body.blocked) {
      // Blocking signs the person out everywhere and hides everything they posted (unblocking does not un-hide: review each one).
      await db.batch([
        db.prepare('UPDATE reviewers SET blocked=1 WHERE id=?').bind(rv.reviewer_id),
        db.prepare('DELETE FROM reviewer_sessions WHERE reviewer_id=?').bind(rv.reviewer_id),
        db.prepare("UPDATE course_reviews SET status='hidden' WHERE reviewer_id=?").bind(rv.reviewer_id)
      ]);
    } else await db.prepare('UPDATE reviewers SET blocked=0 WHERE id=?').bind(rv.reviewer_id).run();
    await log(body.blocked ? 'reviewer_blocked' : 'reviewer_unblocked', String(rv.reviewer_id));
    return json({ ok: true });
  }
  throw new HttpError(400, 'Nothing to change.');
});

export const DELETE = adminRoute<P>(async ({ db, params, log }) => {
  const id = idParam(params.id);
  const r = await db.prepare('DELETE FROM course_reviews WHERE id=?').bind(id).run();
  if (!r.meta.changes) throw new HttpError(404, 'Not found.');
  await log('review_deleted', String(id));
  return json({ ok: true });
});
