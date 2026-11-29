import { cookies } from 'next/headers';
import { getEnv, json, sameOriginJson, clientIpHash, audit, clearCookie, SESSION_COOKIE, PENDING_COOKIE } from '@/lib/auth';
import { sha256Hex } from '@/lib/crypto';
export const dynamic = 'force-dynamic';
export async function POST() {
  if (!(await sameOriginJson())) return json({ error: 'Bad request.' }, 403);
  const env = await getEnv(), jar = await cookies();
  for (const n of [SESSION_COOKIE, PENDING_COOKIE]) {
    const t = jar.get(n)?.value;
    if (t) { await env.DB.prepare('DELETE FROM sessions WHERE id_hash=?').bind(await sha256Hex(t)).run(); await clearCookie(n); }
  }
  await audit(env.DB, null, 'logout', await clientIpHash(env.AUTH_SECRET));
  return json({ ok: true });
}
