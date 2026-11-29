import { getEnv, json, sameOriginJson, clientIp, clientIpHash, rateHit, verifyTurnstile, audit, startSession, LIMITS } from '@/lib/auth';
import { verifyPassword, dummyVerify, sha256Hex } from '@/lib/crypto';
export const dynamic = 'force-dynamic';

const BAD = { error: 'Email or password is incorrect.' };
export async function POST(req: Request) {
  if (!(await sameOriginJson())) return json({ error: 'Bad request.' }, 403);
  const env = await getEnv(), db = env.DB;
  if (!env.AUTH_PEPPER || !env.AUTH_SECRET) return json({ error: 'Server is not configured.' }, 500);
  let b: { email?: unknown; password?: unknown; turnstileToken?: unknown };
  try { b = await req.json(); } catch { return json({ error: 'Bad request.' }, 400); }
  const email = typeof b.email === 'string' ? b.email.trim().toLowerCase() : '', password = typeof b.password === 'string' ? b.password : '';
  if (!email || email.length > 254 || !password || new TextEncoder().encode(password).length > 256) return json(BAD, 401);

  const ipHash = await clientIpHash(env.AUTH_SECRET);
  // 1) cheap checks first, so bots cannot make us spend CPU on password hashing
  if (!(await rateHit(db, 'ip:' + ipHash, LIMITS.loginPerIp, LIMITS.windowSec))) return json({ error: 'Too many attempts. Try again later.' }, 429);
  if (!(await verifyTurnstile(env, b.turnstileToken, await clientIp()))) { await audit(db, null, 'turnstile_fail', ipHash); return json({ error: 'Verification failed. Please try again.' }, 400); }
  const acct = await sha256Hex('acct|' + email);
  if (!(await rateHit(db, 'acct:' + acct, LIMITS.loginPerAccount, LIMITS.windowSec))) return json({ error: 'Too many attempts. Try again later.' }, 429);

  // 2) password (same work whether or not the account exists)
  const u = await db.prepare('SELECT id,password_hash,totp_enabled FROM admin_users WHERE email=?').bind(email).first<{ id: number; password_hash: string; totp_enabled: number }>();
  const ok = u ? await verifyPassword(password, u.password_hash, env.AUTH_PEPPER) : await dummyVerify(password, env.AUTH_PEPPER);
  if (!u || !ok) { await audit(db, u?.id ?? null, 'login_fail', ipHash); return json(BAD, 401); }
  if (!u.totp_enabled) { await audit(db, u.id, 'login_blocked_no_2fa', ipHash); return json(BAD, 401); }  // 2FA is mandatory: no session without it

  // a correct password clears this account's failure counter (only wrong guesses should count against the limit)
  await db.prepare('DELETE FROM rate_limits WHERE key=?').bind('acct:' + acct).run();

  // 3) password ok -> short-lived "pending" session; real access only after the 2FA step
  await db.prepare('DELETE FROM sessions WHERE expires_at<?').bind(new Date().toISOString()).run();
  await db.prepare('DELETE FROM rate_limits WHERE expires<?').bind(Math.floor(Date.now() / 1000)).run();
  await startSession(db, u.id, 'mfa');
  await audit(db, u.id, 'login_password_ok', ipHash);
  return json({ ok: true, next: 'mfa' });
}
