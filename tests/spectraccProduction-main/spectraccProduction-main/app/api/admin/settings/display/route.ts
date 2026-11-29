import { adminRoute } from '@/lib/admin-api';
import { json } from '@/lib/auth';
import { parseDisplay } from '@/lib/admin/settings';
export const dynamic = 'force-dynamic';
export const PUT = adminRoute(async ({ db, body, log }) => {
  const { module, patch } = parseDisplay(body);
  const cur = await db.prepare('SELECT config FROM display_settings WHERE module=?').bind(module).first<{ config: string }>();
  let base: Record<string, unknown> = {}; try { base = cur ? JSON.parse(cur.config) : {}; } catch { }
  await db.prepare('INSERT INTO display_settings (module,config) VALUES (?,?) ON CONFLICT(module) DO UPDATE SET config=excluded.config').bind(module, JSON.stringify({ ...base, ...patch })).run();
  await log('settings_display', module); return json({ ok: true });
});
