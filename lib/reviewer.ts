// Server-side helpers for visitor sign-in (email + one-time 6-digit code) and course reviews.
import { cookies } from 'next/headers';
import { randomToken, sha256Hex } from './crypto';

export const REVIEWER_COOKIE = '__Host-scc_reviewer';
export const REVIEWER_SESSION_TTL = 7 * 24 * 3600; // seconds: stay signed in for a week after a correct code
export const OTP_TTL = 10 * 60;                    // seconds a code is valid
export const OTP_MAX_ATTEMPTS = 5;                 // wrong guesses before the code is destroyed
export const REVIEW_LIMITS = {
  otpPerIp: 8, otpPerIpWindow: 3600,               // codes requested per IP per hour
  otpPerEmail: 3, otpPerEmailWindow: 900,          // codes requested per email per 15 min
  verifyPerIp: 20, verifyPerIpWindow: 900,         // code checks per IP per 15 min
  verifyPerEmail: 10, verifyPerEmailWindow: 900,   // code checks per email per 15 min (across several fresh codes)
  postsPerReviewer: 10, postsWindow: 3600,
  commentMax: 1000, nameMin: 2, nameMax: 40
};
export type Reviewer = { id: number; email: string; display_name: string | null };

const cookieOpts = (maxAge: number) => ({ httpOnly: true, secure: true, sameSite: 'lax' as const, path: '/', maxAge });

/** Creates a session for a verified reviewer. Only the token's SHA-256 is stored; the token itself lives in the cookie. */
export async function startReviewerSession(db: D1Database, reviewerId: number) {
  const token = randomToken(32), nowIso = new Date().toISOString();
  await db.prepare('DELETE FROM reviewer_sessions WHERE expires_at<?').bind(nowIso).run();
  await db.prepare('INSERT INTO reviewer_sessions (id_hash,reviewer_id,expires_at) VALUES (?,?,?)')
    .bind(await sha256Hex(token), reviewerId, new Date(Date.now() + REVIEWER_SESSION_TTL * 1000).toISOString()).run();
  (await cookies()).set(REVIEWER_COOKIE, token, cookieOpts(REVIEWER_SESSION_TTL));
}

/** The signed-in reviewer for this request, or null (no cookie, expired, or blocked by an admin). */
export async function getReviewer(db: D1Database): Promise<Reviewer | null> {
  const token = (await cookies()).get(REVIEWER_COOKIE)?.value;
  if (!token || token.length > 128) return null;
  return db.prepare('SELECT r.id,r.email,r.display_name FROM reviewer_sessions s JOIN reviewers r ON r.id=s.reviewer_id WHERE s.id_hash=? AND s.expires_at>? AND r.blocked=0')
    .bind(await sha256Hex(token), new Date().toISOString()).first<Reviewer>();
}

export async function endReviewerSession(db: D1Database) {
  const jar = await cookies(), token = jar.get(REVIEWER_COOKIE)?.value;
  if (token && token.length <= 128) await db.prepare('DELETE FROM reviewer_sessions WHERE id_hash=?').bind(await sha256Hex(token)).run();
  jar.set(REVIEWER_COOKIE, '', cookieOpts(0));
}

/** Sends the code through Resend (already used for admin password recovery). Returns false on any failure. */
export async function sendOtpEmail(env: CloudflareEnv, to: string, code: string): Promise<boolean> {
  const mins = Math.round(OTP_TTL / 60);
  const html = `<div style="font-family:Arial,sans-serif;line-height:1.6;color:#17324d"><h2>Your verification code</h2><p>Use this code to rate or comment on a course at Spectra Citra Cendekia:</p><p style="font-size:32px;font-weight:700;letter-spacing:8px;margin:16px 0">${code}</p><p>It expires in ${mins} minutes and works once. Nobody from Spectra CC will ever ask you for it.</p><p>If you did not request this, you can ignore this email.</p></div>`;
  try {
    const r = await fetch(env.RESEND_API_URL || 'https://api.resend.com/emails', {
      method: 'POST', headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' },
      body: JSON.stringify({ from: env.EMAIL_FROM, to: [to], subject: `${code} is your Spectra CC verification code`, html, text: `Your Spectra CC verification code is ${code}. It expires in ${mins} minutes. If you did not request it, ignore this email.` })
    });
    return r.ok;
  } catch { return false; }
}
