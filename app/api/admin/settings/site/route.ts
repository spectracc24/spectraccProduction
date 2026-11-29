import { adminRoute } from '@/lib/admin-api';
import { json } from '@/lib/auth';
import { parseSite } from '@/lib/admin/settings';
export const dynamic = 'force-dynamic';
export const PUT = adminRoute(async ({ db, body, log }) => {
  const v = parseSite(body);
  await db.batch(Object.entries(v).map(([k, val]) => db.prepare('INSERT INTO site_settings (key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').bind(k, val)));
  await log('settings_site'); return json({ ok: true });
});
