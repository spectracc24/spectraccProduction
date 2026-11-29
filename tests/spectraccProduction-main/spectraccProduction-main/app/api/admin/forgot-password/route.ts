import { getEnv, json, sameOriginJson, clientIpHash, rateHit, audit } from '@/lib/auth';
import { randomToken, sha256Hex } from '@/lib/crypto';
export const dynamic = 'force-dynamic';
const GENERIC = { ok: true, message: 'If the account is eligible, a password reset link will be sent to the registered email address.' };

export async function POST(req: Request) {
  if (!(await sameOriginJson())) return json({ error: 'Bad request.' }, 403);
  const env = await getEnv(), db = env.DB;
  if (!env.AUTH_SECRET || !env.RESEND_API_KEY || !env.EMAIL_FROM || !env.SITE_URL) return json({ error: 'Password recovery is not configured. Contact the site administrator.' }, 503);
  let b: { email?: unknown };
  try { b = await req.json(); } catch { return json({ error: 'Bad request.' }, 400); }
  const email = typeof b.email === 'string' ? b.email.trim().toLowerCase() : '';
  if (!email || email.length > 254) return json(GENERIC);
  const ipHash = await clientIpHash(env.AUTH_SECRET);
  const emailHash = await sha256Hex('reset-email|' + email);
  if (!(await rateHit(db, 'reset-ip:' + ipHash, 5, 3600)) || !(await rateHit(db, 'reset-acct:' + emailHash, 3, 3600))) return json(GENERIC);
  const user = await db.prepare('SELECT id,email,totp_enabled FROM admin_users WHERE email=?').bind(email).first<{ id: number; email: string; totp_enabled: number }>();
  // if (!user || !user.totp_enabled) { await audit(db, user?.id ?? null, 'password_reset_requested', ipHash, 'ineligible'); return json(GENERIC); }
  if (!user) {
    await audit(db, null, 'password_reset_requested', ipHash, 'account_not_found');
    return json(GENERIC);
  }

  if (!user.totp_enabled) {
    await audit(db, user.id, 'password_reset_requested', ipHash, 'totp_disabled');
    return json(GENERIC);
  }

  const raw = randomToken(32), tokenHash = await sha256Hex(raw), expires = new Date(Date.now() + 15 * 60 * 1000).toISOString();
  await db.prepare('DELETE FROM password_reset_tokens WHERE user_id=? OR expires_at<?').bind(user.id, new Date().toISOString()).run();
  await db.prepare('INSERT INTO password_reset_tokens (id_hash,user_id,expires_at) VALUES (?,?,?)').bind(tokenHash, user.id, expires).run();
  const url = `${env.SITE_URL.replace(/\/$/, '')}/admin/reset-password?token=${encodeURIComponent(raw)}`;
  const response = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' }, body: JSON.stringify({ from: env.EMAIL_FROM, to: [user.email], subject: 'Reset your Spectra CC admin password', html: `<div style="font-family:Arial,sans-serif;line-height:1.6;color:#17324d"><h2>Password reset request</h2><p>A password reset was requested for your Spectra Citra Cendekia admin account.</p><p><a href="${url}" style="display:inline-block;padding:12px 18px;background:#17324d;color:#fff;text-decoration:none;border-radius:6px">Continue password reset</a></p><p>This link expires in 15 minutes and can only be used once. You will also need your authenticator code.</p><p>If you did not request this, you can ignore this email.</p></div>` }) });
  if (!response.ok) { await db.prepare('DELETE FROM password_reset_tokens WHERE id_hash=?').bind(tokenHash).run(); await audit(db, user.id, 'password_reset_email_failed', ipHash); return json(GENERIC); }
  await audit(db, user.id, 'password_reset_email_sent', ipHash);
  return json(GENERIC);
}
