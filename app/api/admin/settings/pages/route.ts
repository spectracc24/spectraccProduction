import { adminRoute } from '@/lib/admin-api';
import { json } from '@/lib/auth';
import { parsePages } from '@/lib/admin/settings';
export const dynamic = 'force-dynamic';
export const PUT = adminRoute(async ({ db, body, log }) => {
  const rows = parsePages(body);
  await db.batch(rows.map(([p, s]) => db.prepare('INSERT INTO page_status (page,status) VALUES (?,?) ON CONFLICT(page) DO UPDATE SET status=excluded.status').bind(p, s)));
  await log('settings_pages', rows.map(r => r.join('=')).join(',')); return json({ ok: true });
});
