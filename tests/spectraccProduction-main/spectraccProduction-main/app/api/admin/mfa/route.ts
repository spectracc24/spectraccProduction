import { getEnv, json, sameOriginJson, clientIpHash, audit, readSession, startSession, clearCookie, PENDING_COOKIE, LIMITS } from '@/lib/auth';
import { decryptSecret, verifyTotp, hashRecovery, normalizeRecovery } from '@/lib/crypto';
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  if (!(await sameOriginJson())) return json({ error: 'Bad request.' }, 403);
  const env = await getEnv(), db = env.DB, ipHash = await clientIpHash(env.AUTH_SECRET);
  let b: { code?: unknown };
  try { b = await req.json(); } catch { return json({ error: 'Bad request.' }, 400); }
  const code = typeof b.code === 'string' ? b.code.trim() : '';
  if (!code || code.length > 32) return json({ error: 'Enter your code.' }, 400);

  const s = await readSession(db, 'mfa');
  if (!s) return json({ error: 'Your sign-in expired. Start again.', restart: true }, 401);
  // attempts are counted BEFORE checking the code; after 5 the pending session is destroyed
  await db.prepare('UPDATE sessions SET mfa_attempts=mfa_attempts+1 WHERE id_hash=?').bind(s.id_hash).run();
  if (s.mfa_attempts + 1 > LIMITS.mfaAttempts) {
    await db.prepare('DELETE FROM sessions WHERE id_hash=?').bind(s.id_hash).run(); await clearCookie(PENDING_COOKIE);
    await audit(db, s.user_id, 'mfa_locked', ipHash); return json({ error: 'Too many wrong codes. Start again.', restart: true }, 429);
  }

  let good = false;
  if (/^\d{6}$/.test(code) && s.totp_secret_enc) {
    const step = await verifyTotp(await decryptSecret(s.totp_secret_enc, env.AUTH_SECRET), code, Date.now(), s.totp_last_step);
    // atomic: only one request can claim a step, so a captured code cannot be replayed
    if (step !== null) good = (await db.prepare('UPDATE admin_users SET totp_last_step=? WHERE id=? AND totp_last_step<?').bind(step, s.user_id, step).run()).meta.changes === 1;
  } else if (normalizeRecovery(code).length === 10) {
    const h = await hashRecovery(code), list: string[] = JSON.parse(s.recovery_codes || '[]');
    if (list.includes(h)) {
      const next = JSON.stringify(list.filter(x => x !== h));
      good = (await db.prepare('UPDATE admin_users SET recovery_codes=? WHERE id=? AND recovery_codes=?').bind(next, s.user_id, s.recovery_codes).run()).meta.changes === 1;
      if (good) await audit(db, s.user_id, 'recovery_code_used', ipHash, `${list.length - 1} left`);
    }
  }
  if (!good) { await audit(db, s.user_id, 'mfa_fail', ipHash); return json({ error: 'That code is not valid.' }, 401); }

  await db.prepare('DELETE FROM sessions WHERE id_hash=?').bind(s.id_hash).run(); await clearCookie(PENDING_COOKIE);
  await startSession(db, s.user_id, 'full');
  await audit(db, s.user_id, 'login_ok', ipHash);
  return json({ ok: true });
}
