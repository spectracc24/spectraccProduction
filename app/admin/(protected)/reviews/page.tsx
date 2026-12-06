import { getEnv } from '@/lib/auth';
import { ReviewsAdmin, type RRow } from '@/components/admin/ReviewsAdmin';
export const dynamic = 'force-dynamic';
export default async function ReviewsPage() {
  const { DB } = await getEnv();
  const rows = (await DB.prepare(`SELECT v.id, c.title AS course, c.slug, v.display_name AS name, r.email, r.blocked, v.rating, v.comment, v.status, v.created_at
    FROM course_reviews v JOIN courses c ON c.id=v.course_id JOIN reviewers r ON r.id=v.reviewer_id ORDER BY v.created_at DESC, v.id DESC LIMIT 300`).all<RRow>()).results;
  return (<main><h1>Course reviews</h1><p className="muted">Ratings and comments posted by visitors who verified their email. New reviews are published immediately; hide or delete anything inappropriate. Blocking someone signs them out, stops them posting, and hides all their reviews. The most recent 300 are listed.</p>
    <ReviewsAdmin rows={rows} /></main>);
}
