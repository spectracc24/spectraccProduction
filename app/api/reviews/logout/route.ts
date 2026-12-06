import { getEnv, json, sameOriginJson } from '@/lib/auth';
import { endReviewerSession } from '@/lib/reviewer';
export const dynamic = 'force-dynamic';
export async function POST() {
  if (!(await sameOriginJson())) return json({ error: 'Bad request.' }, 403);
  await endReviewerSession((await getEnv()).DB);
  return json({ ok: true });
}
