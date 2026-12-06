import { getEnv, json, sameOriginJson, rateHit } from '@/lib/auth';
import { cleanText } from '@/lib/otp';
import { REVIEW_LIMITS as L, getReviewer } from '@/lib/reviewer';
export const dynamic = 'force-dynamic';
type Ctx = { params: Promise<{ slug: string }> };

async function context(slug: string) {
  const env = await getEnv(), db = env.DB;
  const reviewer = await getReviewer(db);
  const course = await db.prepare("SELECT id FROM courses WHERE slug=? AND publish_state='published'").bind(slug).first<{ id: number }>();
  return { db, reviewer, course };
}

/** Create or update the signed-in visitor's review of this course (one per person per course). */
export async function POST(req: Request, { params }: Ctx) {
  if (!(await sameOriginJson())) return json({ error: 'Bad request.' }, 403);
  const { db, reviewer, course } = await context((await params).slug);
  if (!reviewer) return json({ error: 'Please sign in with your email first.', signedOut: true }, 401);
  if (!course) return json({ error: 'Course not found.' }, 404);
  let b: { rating?: unknown; comment?: unknown; name?: unknown };
  try { b = await req.json(); } catch { return json({ error: 'Bad request.' }, 400); }

  const rating = b.rating;
  if (typeof rating !== 'number' || !Number.isInteger(rating) || rating < 1 || rating > 5) return json({ error: 'Please choose a rating from 1 to 5 stars.', field: 'rating' }, 400);
  const name = cleanText(b.name, L.nameMax, false);
  if (!name || name.length < L.nameMin) return json({ error: `Please enter a display name (${L.nameMin}–${L.nameMax} characters).`, field: 'name' }, 400);
  const comment = cleanText(b.comment, L.commentMax, true);
  if (comment === undefined) return json({ error: `Your comment must be text of at most ${L.commentMax} characters.`, field: 'comment' }, 400);
  if (!(await rateHit(db, 'rv-post:' + reviewer.id, L.postsPerReviewer, L.postsWindow))) return json({ error: 'You are posting too quickly. Please try again later.' }, 429);

  const now = new Date().toISOString();
  // Editing keeps the moderation status, so a review an admin hid stays hidden after being edited.
  await db.batch([
    db.prepare('INSERT INTO course_reviews (course_id,reviewer_id,display_name,rating,comment,created_at,updated_at) VALUES (?,?,?,?,?,?,?) ON CONFLICT(course_id,reviewer_id) DO UPDATE SET display_name=excluded.display_name, rating=excluded.rating, comment=excluded.comment, updated_at=excluded.updated_at')
      .bind(course.id, reviewer.id, name, rating, comment, now, now),
    db.prepare('UPDATE reviewers SET display_name=? WHERE id=?').bind(name, reviewer.id)
  ]);
  return json({ ok: true });
}

/** Remove the signed-in visitor's own review. */
export async function DELETE(_req: Request, { params }: Ctx) {
  if (!(await sameOriginJson())) return json({ error: 'Bad request.' }, 403);
  const { db, reviewer, course } = await context((await params).slug);
  if (!reviewer) return json({ error: 'Please sign in with your email first.', signedOut: true }, 401);
  if (!course) return json({ error: 'Course not found.' }, 404);
  await db.prepare('DELETE FROM course_reviews WHERE course_id=? AND reviewer_id=?').bind(course.id, reviewer.id).run();
  return json({ ok: true });
}
