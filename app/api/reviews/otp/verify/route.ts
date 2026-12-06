import { getEnv, json, sameOriginJson, clientIpHash, rateHit } from '@/lib/auth';
import { sha256Hex, safeEqualStr } from '@/lib/crypto';
import { normalizeEmail, hashOtp, isOtpShape } from '@/lib/otp';
import { OTP_MAX_ATTEMPTS, REVIEW_LIMITS as L, startReviewerSession } from '@/lib/reviewer';
export const dynamic = 'force-dynamic';

const BAD = { error: 'That code is not correct or has expired. Request a new code and try again.' };

/** Step 2: the visitor types the 6-digit code. A correct code starts a session (cookie); the code can be used once. */
export async function POST(req: Request) {
  if (!(await sameOriginJson())) return json({ error: 'Bad request.' }, 403);
  const env = await getEnv(), db = env.DB;
  if (!env.AUTH_SECRET) return json({ error: 'Server is not configured.' }, 500);
  let b: { email?: unknown; code?: unknown };
  try { b = await req.json(); } catch { return json({ error: 'Bad request.' }, 400); }
  const email = normalizeEmail(b.email), code = typeof b.code === 'string' ? b.code.replace(/\s+/g, '') : '';
  if (!email || !isOtpShape(code)) return json(BAD, 400);

  const ipHash = await clientIpHash(env.AUTH_SECRET), emailKey = (await sha256Hex('rv-email|' + email)).slice(0, 32);
  if (!(await rateHit(db, 'rv-ver-ip:' + ipHash, L.verifyPerIp, L.verifyPerIpWindow)) || !(await rateHit(db, 'rv-ver-email:' + emailKey, L.verifyPerEmail, L.verifyPerEmailWindow)))
    return json({ error: 'Too many attempts. Please try again later.' }, 429);

  const now = new Date().toISOString();
  // Count the attempt first, in one atomic statement, so parallel guesses cannot beat the limit.
  const row = await db.prepare('UPDATE reviewer_otps SET attempts=attempts+1 WHERE email=? AND expires_at>? AND attempts<? RETURNING code_hash')
    .bind(email, now, OTP_MAX_ATTEMPTS).first<{ code_hash: string }>();
  if (!row) return json(BAD, 400);
  if (!safeEqualStr(row.code_hash, await hashOtp(email, code, env.AUTH_SECRET))) return json(BAD, 400);

  // Correct: consume the code (single use). If someone else consumed it a moment ago, this changes 0 rows and we stop.
  const used = await db.prepare('DELETE FROM reviewer_otps WHERE email=? AND code_hash=?').bind(email, row.code_hash).run();
  if (!used.meta.changes) return json(BAD, 400);
  await db.prepare('INSERT INTO reviewers (email,last_login_at) VALUES (?,?) ON CONFLICT(email) DO UPDATE SET last_login_at=excluded.last_login_at').bind(email, now).run();
  const r = await db.prepare('SELECT id,blocked,display_name FROM reviewers WHERE email=?').bind(email).first<{ id: number; blocked: number; display_name: string | null }>();
  if (!r || r.blocked) return json(BAD, 400);
  await startReviewerSession(db, r.id);
  return json({ ok: true, displayName: r.display_name });
}
