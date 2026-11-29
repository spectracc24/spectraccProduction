// Pure Web Crypto helpers (no Node-only APIs): runs in Cloudflare Workers, Node 22 (tests, scripts) and browsers.
const enc = new TextEncoder(), dec = new TextDecoder();

export const b64u = {
  enc(b: ArrayBuffer | Uint8Array): string { const u = b instanceof Uint8Array ? b : new Uint8Array(b); let s = ''; for (const x of u) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); },
  dec(s: string): Uint8Array { const p = s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4); const r = atob(p); const u = new Uint8Array(r.length); for (let i = 0; i < r.length; i++) u[i] = r.charCodeAt(i); return u; }
};
export const randomBytes = (n: number) => crypto.getRandomValues(new Uint8Array(n));
export const randomToken = (n = 32) => b64u.enc(randomBytes(n));
export async function sha256Hex(s: string | Uint8Array): Promise<string> {
  const d = new Uint8Array(await crypto.subtle.digest('SHA-256', (typeof s === 'string' ? enc.encode(s) : s) as BufferSource));
  return Array.from(d, x => x.toString(16).padStart(2, '0')).join('');
}
export function timingSafeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a[i] ^ b[i]; return r === 0;
}
export const safeEqualStr = (a: string, b: string) => timingSafeEqual(enc.encode(a), enc.encode(b));

/* ---------- password hashing: PBKDF2-SHA256 + secret pepper ----------
   The Workers runtime refuses more than 100,000 iterations, so that is the ceiling we use.
   The pepper (a Worker secret) is mixed in with HMAC first, so a leaked database alone cannot be attacked offline. */
export const PBKDF2_ITERATIONS = 100_000;
async function derive(password: string, salt: Uint8Array, iterations: number, pepper: string): Promise<Uint8Array> {
  const hk = await crypto.subtle.importKey('raw', enc.encode(pepper), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const peppered = new Uint8Array(await crypto.subtle.sign('HMAC', hk, enc.encode(password)));
  const key = await crypto.subtle.importKey('raw', peppered, 'PBKDF2', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: salt as BufferSource, iterations }, key, 256));
}
export async function hashPassword(password: string, pepper: string, iterations = PBKDF2_ITERATIONS): Promise<string> {
  const salt = randomBytes(16);
  return `pbkdf2-sha256$${iterations}$${b64u.enc(salt)}$${b64u.enc(await derive(password, salt, iterations, pepper))}`;
}
export async function verifyPassword(password: string, stored: string, pepper: string): Promise<boolean> {
  const [alg, it, salt, hash] = stored.split('$'); const iterations = Number(it);
  if (alg !== 'pbkdf2-sha256' || !salt || !hash || !Number.isInteger(iterations) || iterations < 1 || iterations > PBKDF2_ITERATIONS) return false;
  return timingSafeEqual(await derive(password, b64u.dec(salt), iterations, pepper), b64u.dec(hash));
}
// Same cost as a real check, used when the account does not exist (no timing difference between "unknown email" and "wrong password").
export async function dummyVerify(password: string, pepper: string): Promise<false> { await derive(password, new Uint8Array(16), PBKDF2_ITERATIONS, pepper); return false; }

/* ---------- AES-GCM for the TOTP secret stored in D1 ---------- */
async function aesKey(secret: string) {
  return crypto.subtle.importKey('raw', await crypto.subtle.digest('SHA-256', enc.encode('scc-totp-v1|' + secret)), 'AES-GCM', false, ['encrypt', 'decrypt']);
}
export async function encryptSecret(plain: string, secret: string): Promise<string> {
  const iv = randomBytes(12), ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv as BufferSource }, await aesKey(secret), enc.encode(plain));
  return `v1.${b64u.enc(iv)}.${b64u.enc(ct)}`;
}
export async function decryptSecret(blob: string, secret: string): Promise<string> {
  const [v, iv, ct] = blob.split('.'); if (v !== 'v1' || !iv || !ct) throw new Error('bad secret format');
  return dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64u.dec(iv) as BufferSource }, await aesKey(secret), b64u.dec(ct) as BufferSource));
}

/* ---------- TOTP (RFC 6238, SHA-1, 6 digits, 30 s) ---------- */
const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
export function base32Encode(b: Uint8Array): string { let bits = 0, v = 0, o = ''; for (const x of b) { v = (v << 8) | x; bits += 8; while (bits >= 5) { o += B32[(v >>> (bits - 5)) & 31]; bits -= 5; } } if (bits) o += B32[(v << (5 - bits)) & 31]; return o; }
export function base32Decode(s: string): Uint8Array { let bits = 0, v = 0; const out: number[] = []; for (const c of s.toUpperCase().replace(/=+$/, '')) { const i = B32.indexOf(c); if (i < 0) throw new Error('bad base32'); v = (v << 5) | i; bits += 5; if (bits >= 8) { out.push((v >>> (bits - 8)) & 255); bits -= 8; } } return new Uint8Array(out); }
export const newTotpSecret = () => base32Encode(randomBytes(20));
export async function hotp(secret: Uint8Array, counter: number, digits = 6): Promise<string> {
  const key = await crypto.subtle.importKey('raw', secret as BufferSource, { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']);
  const msg = new ArrayBuffer(8); new DataView(msg).setBigUint64(0, BigInt(counter));
  const h = new Uint8Array(await crypto.subtle.sign('HMAC', key, msg)), o = h[19] & 15;
  const bin = ((h[o] & 0x7f) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3];
  return String(bin % 10 ** digits).padStart(digits, '0');
}
/** Returns the accepted 30-second step, or null. Steps <= lastStep are refused, so a code cannot be used twice. */
export async function verifyTotp(secretB32: string, code: string, nowMs: number, lastStep: number): Promise<number | null> {
  if (!/^\d{6}$/.test(code)) return null;
  const secret = base32Decode(secretB32), step = Math.floor(nowMs / 30000); let hit: number | null = null;
  for (const d of [-1, 0, 1]) { const s = step + d, c = await hotp(secret, s); if (safeEqualStr(c, code) && s > lastStep) hit = s; }
  return hit;
}

/* ---------- recovery codes ---------- */
export const newRecoveryCode = () => { const c = base32Encode(randomBytes(7)).slice(0, 10); return c.slice(0, 5) + '-' + c.slice(5); };
export const normalizeRecovery = (s: string) => s.toUpperCase().replace(/[^A-Z2-7]/g, '');
export const hashRecovery = (code: string) => sha256Hex('recovery|' + normalizeRecovery(code));
