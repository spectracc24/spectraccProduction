import { adminRoute } from '@/lib/admin-api';
import { json } from '@/lib/auth';
import { parseSocial } from '@/lib/admin/settings';
export const dynamic = 'force-dynamic';
// Replaces the whole list in one atomic batch (the list is short and order matters).
export const PUT = adminRoute(async ({ db, body, log }) => {
  const links = parseSocial(body);
  await db.batch([db.prepare('DELETE FROM social_links'), ...links.map(l => db.prepare('INSERT INTO social_links (platform,label,handle,url,description,cta,featured,sort_order) VALUES (?,?,?,?,?,?,?,?)').bind(l.platform, l.label, l.handle, l.url, l.description, l.cta, l.featured, l.sort_order))]);
  await log('settings_social', String(links.length)); return json({ ok: true });
});
