// Pure helpers for the visitor email-code sign-in (no Next.js / Cloudflare imports, so they run in unit tests too).
import { randomBytes, sha256Hex } from './crypto.ts';

/** Lower-cased, trimmed, shape-checked email, or null. Deliberately simple: the real check is that the code arrives. */
export function normalizeEmail(v: unknown): string | null {
  if (typeof v !== 'string') return null;
  const e = v.trim().toLowerCase();
  if (e.length < 5 || e.length > 254) return null;
  return /^[^@\s<>"'(),;:\\]+@[^@\s<>"'(),;:\\]+\.[^@\s<>"'(),;:\\]{2,}$/.test(e) ? e : null;
}

/** Uniformly random 6 digits (rejection sampling, so there is no modulo bias). Leading zeros are kept. */
export function newOtp(): string {
  const LIMIT = 4_294_000_000; // largest multiple of 1,000,000 below 2^32
  for (;;) {
    const b = randomBytes(4), n = ((b[0] << 24) | (b[1] << 16) | (b[2] << 8) | b[3]) >>> 0;
    if (n < LIMIT) return String(n % 1_000_000).padStart(6, '0');
  }
}

/** Keyed hash: the code is bound to the email and to a server secret, so a copy of the database is not enough to read it. */
export const hashOtp = (email: string, code: string, secret: string) => sha256Hex(`rv-otp|${email}|${code}|${secret}`);

export const isOtpShape = (v: unknown): v is string => typeof v === 'string' && /^\d{6}$/.test(v);

/** "jane.doe@gmail.com" -> "ja***@gmail.com". Shown only to the signed-in person themselves. */
export function maskEmail(e: string): string {
  const at = e.lastIndexOf('@'); if (at < 1) return '***';
  return e.slice(0, Math.min(2, at)) + '***' + e.slice(at);
}

/** Cleans a visitor-typed name or comment: normalises newlines, strips control characters, collapses runs of blank lines. */
export function cleanText(v: unknown, max: number, multiline: boolean): string | null | undefined {
  if (v === undefined || v === null) return null;
  if (typeof v !== 'string') return undefined; // undefined = invalid type
  // eslint-disable-next-line no-control-regex
  let t = v.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u200B-\u200F\u202A-\u202E\u2066-\u2069]/g, '');
  t = multiline ? t.replace(/\n{3,}/g, '\n\n').trim() : t.replace(/\s+/g, ' ').trim();
  if (!t) return null;
  return t.length > max ? undefined : t;
}
