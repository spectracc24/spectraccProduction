import { getEnv, json, sameOriginJson, clientIpHash, rateHit, audit } from '@/lib/auth';
import { hashPassword, sha256Hex, decryptSecret, verifyTotp } from '@/lib/crypto';
export const dynamic = 'force-dynamic';
export async function POST(req: Request) {
  if (!(await sameOriginJson())) return json({ error: 'Bad request.' }, 403);
  const env = await getEnv(), db = env.DB, ipHash = await clientIpHash(env.AUTH_SECRET);
  if (!env.AUTH_SECRET || !env.AUTH_PEPPER) return json({ error: 'Server is not configured.' }, 500);
  if (!(await rateHit(db, 'reset-complete-ip:' + ipHash, 10, 900))) return json({ error: 'Too many attempts. Try again later.' }, 429);
  let b: { token?: unknown; code?: unknown; password?: unknown }; try { b = await req.json(); } catch { return json({ error: 'Bad request.' }, 400) }
  const token = typeof b.token === 'string' ? b.token : '', code = typeof b.code === 'string' ? b.code.trim() : '', password = typeof b.password === 'string' ? b.password : '';
  if (token.length < 30 || token.length > 200 || !/^[0-9]{6}$/.test(code) || password.length < 14 || password.length > 128) return json({ error: 'Check the reset link, authenticator code, and password requirements.' }, 400);
  const tokenHash = await sha256Hex(token);
  const row = await db.prepare(`SELECT t.id_hash,t.user_id,t.expires_at,u.totp_secret_enc,u.totp_enabled,u.totp_last_step FROM password_reset_tokens t JOIN admin_users u ON u.id=t.user_id WHERE t.id_hash=? AND t.used_at IS NULL AND t.expires_at>?`).bind(tokenHash, new Date().toISOString()).first<{ id_hash: string; user_id: number; totp_secret_enc: string | null; totp_enabled: number; totp_last_step: number }>();
  if (!row || !row.totp_enabled || !row.totp_secret_enc) { await audit(db, row?.user_id ?? null, 'password_reset_failed', ipHash, 'invalid token or MFA unavailable'); return json({ error: 'This reset link is invalid or expired. Request a new one.' }, 400) }
  const step = await verifyTotp(await decryptSecret(row.totp_secret_enc, env.AUTH_SECRET), code, Date.now(), row.totp_last_step);
  if (step === null) { await audit(db, row.user_id, 'password_reset_mfa_failed', ipHash); return json({ error: 'The authenticator code is invalid or has already been used.' }, 401) }
  const passwordHash = await hashPassword(password, env.AUTH_PEPPER);
  const now = new Date().toISOString();
  const results = await db.batch([
    db.prepare('UPDATE password_reset_tokens SET used_at=? WHERE id_hash=? AND used_at IS NULL AND expires_at>?').bind(now, tokenHash, now),
    db.prepare(`UPDATE admin_users SET password_hash=?,totp_last_step=? WHERE id=? AND totp_last_step<? AND EXISTS (SELECT 1 FROM password_reset_tokens WHERE id_hash=? AND used_at=?)`).bind(passwordHash, step, row.user_id, step, tokenHash, now),
    db.prepare(`DELETE FROM sessions WHERE user_id=? AND EXISTS (SELECT 1 FROM admin_users WHERE id=? AND password_hash=?)`).bind(row.user_id, row.user_id, passwordHash),
    db.prepare(`DELETE FROM password_reset_tokens WHERE user_id=? AND id_hash<>? AND EXISTS (SELECT 1 FROM admin_users WHERE id=? AND password_hash=?)`).bind(row.user_id, tokenHash, row.user_id, passwordHash)
  ]);
  if (results[0].meta.changes !== 1 || results[1].meta.changes !== 1) { await audit(db, row.user_id, 'password_reset_failed', ipHash, 'token race or TOTP replay'); return json({ error: 'The reset link or authenticator code is no longer valid. Request a new link.' }, 400) }
  await audit(db, row.user_id, 'password_reset_completed', ipHash);
  return json({ ok: true });
}
