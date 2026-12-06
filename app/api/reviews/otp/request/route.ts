import { getEnv, json, sameOriginJson, clientIp, clientIpHash, rateHit, verifyTurnstile } from '@/lib/auth';
import { sha256Hex } from '@/lib/crypto';
import { normalizeEmail, newOtp, hashOtp } from '@/lib/otp';
import { OTP_TTL, REVIEW_LIMITS as L, sendOtpEmail } from '@/lib/reviewer';
export const dynamic = 'force-dynamic';

/** Step 1: the visitor types their email; we email a 6-digit code. Any email address works (Gmail, Outlook, Yahoo...); no account is created yet. */
export async function POST(req: Request) {
  if (!(await sameOriginJson())) return json({ error: 'Bad request.' }, 403);
  const env = await getEnv(), db = env.DB;
  if (!env.AUTH_SECRET || !env.RESEND_API_KEY || !env.EMAIL_FROM) return json({ error: 'Sign-in by email is not configured. Please try again later.' }, 503);
  let b: { email?: unknown; turnstileToken?: unknown };
  try { b = await req.json(); } catch { return json({ error: 'Bad request.' }, 400); }
  const email = normalizeEmail(b.email);
  if (!email) return json({ error: 'Please enter a valid email address.' }, 400);

  // cheap checks first: per-IP limit, then Turnstile (stops scripts from using us to spam inboxes), then per-email limit
  const ipHash = await clientIpHash(env.AUTH_SECRET);
  if (!(await rateHit(db, 'rv-otp-ip:' + ipHash, L.otpPerIp, L.otpPerIpWindow))) return json({ error: 'Too many requests. Please try again later.' }, 429);
  if (!(await verifyTurnstile(env, b.turnstileToken, await clientIp()))) return json({ error: 'Verification failed. Please try again.' }, 400);
  const emailKey = (await sha256Hex('rv-email|' + email)).slice(0, 32);
  if (!(await rateHit(db, 'rv-otp-email:' + emailKey, L.otpPerEmail, L.otpPerEmailWindow))) return json({ error: 'A code was sent recently. Please check your inbox (and spam folder), or wait a few minutes.' }, 429);

  const blocked = await db.prepare('SELECT blocked FROM reviewers WHERE email=?').bind(email).first<{ blocked: number }>();
  // A blocked address gets the same answer as everyone else but no email, so blocking is not revealed.
  if (blocked?.blocked) return json({ ok: true, ttl: OTP_TTL });

  const code = newOtp(), now = new Date();
  await db.prepare('INSERT INTO reviewer_otps (email,code_hash,expires_at,attempts,created_at) VALUES (?,?,?,0,?) ON CONFLICT(email) DO UPDATE SET code_hash=excluded.code_hash, expires_at=excluded.expires_at, attempts=0, created_at=excluded.created_at')
    .bind(email, await hashOtp(email, code, env.AUTH_SECRET), new Date(now.getTime() + OTP_TTL * 1000).toISOString(), now.toISOString()).run();
  await db.prepare('DELETE FROM reviewer_otps WHERE expires_at<?').bind(now.toISOString()).run();
  if (!(await sendOtpEmail(env, email, code))) {
    await db.prepare('DELETE FROM reviewer_otps WHERE email=?').bind(email).run();
    return json({ error: 'We could not send the email. Please try again in a moment.' }, 502);
  }
  return json({ ok: true, ttl: OTP_TTL });
}
