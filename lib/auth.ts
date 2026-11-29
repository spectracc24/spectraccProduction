import { getCloudflareContext } from '@opennextjs/cloudflare';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { randomToken, sha256Hex } from './crypto';

export const SESSION_COOKIE = '__Host-scc_session', PENDING_COOKIE = '__Host-scc_pending';
export const SESSION_TTL = 8 * 3600, PENDING_TTL = 300;
export const LIMITS = { loginPerIp: 10, loginPerAccount: 5, windowSec: 900, mfaAttempts: 5 };
export type AdminUser = { id: number; email: string };

export async function getEnv() { return (await getCloudflareContext({ async: true })).env; }
export const json = (data: unknown, status = 200) => Response.json(data, { status, headers: { 'cache-control': 'no-store' } });
const cookieOpts = (maxAge: number) => ({ httpOnly: true, secure: true, sameSite: 'strict' as const, path: '/', maxAge });

/** State-changing admin requests must come from our own origin and be JSON (CSRF defence on top of SameSite=Strict cookies). */
export async function sameOriginJson(): Promise<boolean> {
  const h = await headers(), origin = h.get('origin'), host = h.get('host');
  if (!origin || !host) return false;
  try { if (new URL(origin).host !== host) return false; } catch { return false; }
  return (h.get('content-type') || '').toLowerCase().startsWith('application/json');
}
export async function clientIpHash(secret: string): Promise<string> {
  const ip = (await headers()).get('cf-connecting-ip') || 'unknown';
  return (await sha256Hex(`ip|${ip}|${secret}`)).slice(0, 32);
}
export async function clientIp(): Promise<string | null> { return (await headers()).get('cf-connecting-ip'); }

/** Counts one hit and says whether the caller is still within the limit. Single atomic statement. */
export async function rateHit(db: D1Database, key: string, limit: number, windowSec: number): Promise<boolean> {
  const now = Math.floor(Date.now() / 1000), w = String(Math.floor(now / windowSec));
  const r = await db.prepare('INSERT INTO rate_limits (key,window,count,expires) VALUES (?,?,1,?) ON CONFLICT(key,window) DO UPDATE SET count=count+1 RETURNING count')
    .bind(key, w, now + windowSec * 2).first<{ count: number }>();
  return (r?.count ?? 1) <= limit;
}

/** Server-side Turnstile check. Fails closed: no secret, no token, network error or an unsuccessful answer all mean "not verified". */
export async function verifyTurnstile(env: CloudflareEnv, token: unknown, ip: string | null): Promise<boolean> {
  if (!env.TURNSTILE_SECRET || typeof token !== 'string' || !token || token.length > 2048) return false;
  const body = new URLSearchParams({ secret: env.TURNSTILE_SECRET, response: token }); if (ip) body.set('remoteip', ip);
  try {
    const r = await fetch(env.TURNSTILE_VERIFY_URL || 'https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body });
    return r.ok && ((await r.json()) as { success?: boolean }).success === true;
  } catch { return false; }
}

export async function audit(db: D1Database, userId: number | null, action: string, ipHash: string, detail?: string) {
  try { await db.prepare('INSERT INTO audit_log (user_id,action,detail,ip_hash) VALUES (?,?,?,?)').bind(userId, action, detail ?? null, ipHash).run(); } catch { /* auditing must never break a request */ }
}

/** Creates a session. Only the SHA-256 of the token is stored; the token itself exists only in the cookie. */
export async function startSession(db: D1Database, userId: number, stage: 'mfa' | 'full') {
  const token = randomToken(32), ttl = stage === 'full' ? SESSION_TTL : PENDING_TTL;
  await db.prepare('INSERT INTO sessions (id_hash,user_id,expires_at,stage) VALUES (?,?,?,?)').bind(await sha256Hex(token), userId, new Date(Date.now() + ttl * 1000).toISOString(), stage).run();
  (await cookies()).set(stage === 'full' ? SESSION_COOKIE : PENDING_COOKIE, token, cookieOpts(ttl));
}
export async function clearCookie(name: string) { (await cookies()).set(name, '', { ...cookieOpts(0), maxAge: 0 }); }

type SessRow = { id_hash: string; mfa_attempts: number; user_id: number; email: string; totp_secret_enc: string | null; totp_enabled: number; totp_last_step: number; recovery_codes: string };
export async function readSession(db: D1Database, stage: 'mfa' | 'full'): Promise<SessRow | null> {
  const token = (await cookies()).get(stage === 'full' ? SESSION_COOKIE : PENDING_COOKIE)?.value;
  if (!token || token.length > 128) return null;
  return db.prepare(`SELECT s.id_hash,s.mfa_attempts,u.id AS user_id,u.email,u.totp_secret_enc,u.totp_enabled,u.totp_last_step,u.recovery_codes
    FROM sessions s JOIN admin_users u ON u.id=s.user_id WHERE s.id_hash=? AND s.stage=? AND s.expires_at>?`)
    .bind(await sha256Hex(token), stage, new Date().toISOString()).first<SessRow>();
}
/** For admin pages: redirects to the login form when there is no fully signed-in session. */
export async function requireAdmin(): Promise<AdminUser> {
  const env = await getEnv(), s = await readSession(env.DB, 'full');
  if (!s) redirect('/admin/login');
  return { id: s.user_id, email: s.email };
}
/** For admin API routes: returns null when not signed in (caller answers 401). Never redirects. */
export async function adminOrNull(): Promise<AdminUser | null> {
  const env = await getEnv(), s = await readSession(env.DB, 'full');
  return s ? { id: s.user_id, email: s.email } : null;
}
