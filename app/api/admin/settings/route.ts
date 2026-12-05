import { adminRoute } from '@/lib/admin-api';
import { json } from '@/lib/auth';
export const dynamic = 'force-dynamic';
export const GET = adminRoute(async ({ db }) => {
  const [s, l, p, d] = await db.batch([db.prepare('SELECT key,value FROM site_settings'), db.prepare('SELECT * FROM social_links ORDER BY sort_order'), db.prepare('SELECT page,status FROM page_status'), db.prepare('SELECT module,config FROM display_settings')]);
  return json({ settings: s.results, links: l.results, pages: p.results, display: d.results });
});
