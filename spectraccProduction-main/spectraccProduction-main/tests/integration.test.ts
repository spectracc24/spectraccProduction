// Run (with the Worker on :8810 and tests/mock-turnstile.mjs on :8899):
//   node --experimental-strip-types --no-warnings tests/integration.test.ts
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { hotp, base32Decode, sha256Hex } from '../lib/crypto.ts';

const BASE = 'http://localhost:8810', ORIGIN = BASE, S = JSON.parse(fs.readFileSync('/tmp/admin-secrets.json', 'utf8')) as { email: string; password: string; totp: string; codes: string[] };
let pass = 0, fail = 0, ipn = 10;
const ok = (name: string, cond: boolean, extra = '') => { cond ? pass++ : fail++; console.log((cond ? 'PASS ' : 'FAIL ') + name + (cond ? '' : '   <-- ' + extra)); };
const ip = () => `203.0.113.${++ipn}`;                       // each scenario uses its own client IP so rate limits do not bleed between tests
const jar = (res: Response, into: Record<string, string> = {}) => { for (const c of res.headers.getSetCookie()) { const [kv] = c.split(';'); const i = kv.indexOf('='); into[kv.slice(0, i)] = kv.slice(i + 1); } return into; };
const cookieHeader = (c: Record<string, string>) => Object.entries(c).filter(([, v]) => v).map(([k, v]) => `${k}=${v}`).join('; ');
async function post(path: string, body: unknown, o: { ip?: string; cookies?: Record<string, string>; origin?: string | null; ctype?: string } = {}) {
  const h: Record<string, string> = { 'content-type': o.ctype ?? 'application/json', 'cf-connecting-ip': o.ip ?? '198.51.100.1' };
  if (o.origin !== null) h.origin = o.origin ?? ORIGIN; if (o.cookies) h.cookie = cookieHeader(o.cookies);
  return fetch(BASE + path, { method: 'POST', headers: h, body: typeof body === 'string' ? body : JSON.stringify(body), redirect: 'manual' });
}
const get = (path: string, cookies?: Record<string, string>) => fetch(BASE + path, { redirect: 'manual', headers: cookies ? { cookie: cookieHeader(cookies) } : {} });
const d1 = (sql: string) => JSON.parse(execFileSync('npx', ['wrangler', 'd1', 'execute', 'spectracc', '--local', '--json', '--command', sql], { encoding: 'utf8', env: { ...process.env, CI: '1' } }))[0].results as Record<string, unknown>[];
const totpNow = async (offset = 0) => hotp(base32Decode(S.totp), Math.floor(Date.now() / 30000) + offset);
const login = async (email = S.email, password = S.password, token = 'good-token', ipAddr = ip()) => post('/api/admin/login', { email, password, turnstileToken: token }, { ip: ipAddr });
async function fullSession() {                                // helper: complete login with a fresh TOTP step; returns cookies
  const l = await login(); const c = jar(l); const code = await totpNow();
  const m = await post('/api/admin/mfa', { code }, { cookies: c }); return { l, m, cookies: jar(m, { ...c }) };
}

// ---- access control without a session
let r = await get('/admin'); ok('GET /admin without session redirects to login', r.status === 307 && (r.headers.get('location') || '').endsWith('/admin/login'), String(r.status));
r = await get('/admin/login'); let t = await r.text();
ok('login page renders (200)', r.status === 200 && t.includes('Admin sign-in'));
ok('login page: noindex + no-store headers', /noindex/.test(r.headers.get('x-robots-tag') || '') && /no-store/.test(r.headers.get('cache-control') || ''));
ok('login page has no public site header/footer', !t.includes('class="hdr"') && !t.includes('class="ftr"'));
ok('security headers present', r.headers.get('x-frame-options') === 'DENY' && r.headers.get('x-content-type-options') === 'nosniff');
r = await get('/api/admin/me'); ok('GET /api/admin/me without session = 401', r.status === 401);

// ---- CSRF / request shape
r = await post('/api/admin/login', { email: S.email, password: S.password, turnstileToken: 'good-token' }, { origin: 'https://evil.example' }); ok('login from a foreign Origin = 403', r.status === 403);
r = await post('/api/admin/login', { email: S.email }, { origin: null }); ok('login without Origin = 403', r.status === 403);
r = await post('/api/admin/login', 'email=a&password=b', { ctype: 'application/x-www-form-urlencoded' }); ok('login with form content-type = 403', r.status === 403);

// ---- Turnstile is verified server-side
const tsIp = ip();
r = await post('/api/admin/login', { email: S.email, password: S.password }, { ip: tsIp }); ok('missing Turnstile token = 400', r.status === 400);
r = await login(S.email, S.password, 'bad-token', tsIp); ok('invalid Turnstile token = 400 (rejected by siteverify)', r.status === 400);
r = await login(S.email, S.password, 'good-token', tsIp);
const last = await (await fetch('http://127.0.0.1:8899/last')).json() as Record<string, string>;
ok('Worker called siteverify with secret, token and client IP, form-encoded POST', last.secret === 'test-secret' && last.response === 'good-token' && last.remoteip === tsIp && last.method === 'POST' && /urlencoded/.test(last.ctype), JSON.stringify(last));
ok('valid Turnstile + correct password passes step 1', r.status === 200 && (await r.json() as { next: string }).next === 'mfa');

// ---- wrong credentials: generic error, same shape for unknown account
const a = await login(S.email, 'wrong-password-123'), b = await login('nobody@example.org', 'wrong-password-123');
ok('wrong password = 401', a.status === 401); ok('unknown email = 401 with identical message', b.status === 401 && (await a.text()) === (await b.text()));

// ---- rate limiting (per account and per IP) happens before password hashing
const rl = 'ratelimit@example.org', rlIp = ip(); const codes: number[] = [];
for (let i = 0; i < 7; i++) codes.push((await login(rl, 'x'.repeat(16), 'good-token', rlIp)).status);
ok('account limit: attempts 1-5 = 401, then 429', codes.slice(0, 5).every(c => c === 401) && codes[5] === 429 && codes[6] === 429, codes.join(','));
r = await login(rl, S.password); ok('account limit holds even from another IP', r.status === 429);
const ipLimit = ip(), res: number[] = []; for (let i = 0; i < 12; i++) res.push((await login(`u${i}@example.org`, 'x'.repeat(16), 'good-token', ipLimit)).status);
ok('IP limit: first 10 handled, then 429', res.slice(0, 10).every(c => c === 401) && res[10] === 429 && res[11] === 429, res.join(','));

// successful logins do not count toward the account limit
const many: number[] = []; for (let i = 0; i < 7; i++) { const x = await login(); many.push(x.status); }
ok('7 successful logins in a row are not rate limited', many.every(c => c === 200), many.join(','));

// ---- step 2 (2FA): pending session is not enough
const l1 = await login(); let pend = jar(l1);
const setc = l1.headers.getSetCookie().find(c => c.startsWith('__Host-scc_pending=')) || '';
ok('pending cookie flags: HttpOnly, Secure, SameSite=Strict, Path=/, no Domain', /HttpOnly/i.test(setc) && /Secure/i.test(setc) && /SameSite=Strict/i.test(setc) && /Path=\//.test(setc) && !/Domain=/i.test(setc), setc);
r = await get('/admin', pend); ok('/admin with only a pending (password-only) session is refused', r.status === 307);
r = await get('/api/admin/me', pend); ok('/api/admin/me with pending session = 401', r.status === 401);
for (let i = 0; i < 5; i++) { r = await post('/api/admin/mfa', { code: '000000' }, { cookies: pend }); }
ok('wrong 2FA codes = 401', r.status === 401);
r = await post('/api/admin/mfa', { code: '000000' }, { cookies: pend }); ok('6th wrong code locks the pending session (429)', r.status === 429);
r = await post('/api/admin/mfa', { code: await totpNow() }, { cookies: pend }); ok('after lockout even the correct code is refused', r.status === 401);

// ---- successful sign-in
const ok1 = await fullSession(); const sess = ok1.cookies;
ok('correct TOTP completes sign-in', ok1.m.status === 200);
const fc = ok1.m.headers.getSetCookie().find(c => c.startsWith('__Host-scc_session=')) || '';
ok('session cookie flags: HttpOnly, Secure, SameSite=Strict, Path=/', /HttpOnly/i.test(fc) && /Secure/i.test(fc) && /SameSite=Strict/i.test(fc) && /Path=\//.test(fc), fc);
r = await get('/admin', sess); t = await r.text(); ok('/admin with full session = 200 dashboard', r.status === 200 && t.includes('Dashboard') && t.includes('published'));
r = await get('/api/admin/me', sess); ok('/api/admin/me returns the signed-in email', r.status === 200 && (await r.json() as { email: string }).email === S.email);
r = await get('/admin/login', sess); ok('login page redirects away when already signed in', r.status === 307);
r = await get('/admin', { '__Host-scc_session': 'forged-token' }); ok('forged session cookie is refused', r.status === 307);

// ---- the database never holds the raw token
const token = sess['__Host-scc_session'], rows = d1("SELECT id_hash,stage FROM sessions WHERE stage='full'");
const h = await sha256Hex(token);
ok('sessions table stores SHA-256 of the token, not the token', rows.some(x => x.id_hash === h) && !rows.some(x => x.id_hash === token));

// ---- replay protection and clock window
const lr = await login(); const lc = jar(lr); const used = await totpNow();
r = await post('/api/admin/mfa', { code: used }, { cookies: lc });
ok('TOTP code used in the sign-in above is refused (replay)', r.status === 401, String(r.status));
r = await post('/api/admin/mfa', { code: await totpNow(1) }, { cookies: lc });
ok('next 30-second step is accepted (clock-drift window)', r.status === 200, String(r.status));

// ---- recovery codes work once
const rc1 = await login(); ok('recovery flow: password step succeeded (not rate limited)', rc1.status === 200, String(rc1.status)); const rcc = jar(rc1);
r = await post('/api/admin/mfa', { code: S.codes[0].toLowerCase() }, { cookies: rcc }); ok('recovery code signs in', r.status === 200);
const rc2 = await login(); ok('second recovery attempt: password step succeeded', rc2.status === 200, String(rc2.status)); const rcc2 = jar(rc2);
r = await post('/api/admin/mfa', { code: S.codes[0] }, { cookies: rcc2 }); ok('the same recovery code cannot be used twice', r.status === 401);

// ---- expiry, logout
d1(`UPDATE sessions SET expires_at='2000-01-01T00:00:00.000Z' WHERE id_hash='${h}'`);
r = await get('/admin', sess); ok('expired session is refused', r.status === 307);
const l3 = await login(); ok('fresh login: password step succeeded', l3.status === 200, String(l3.status)); const c3 = jar(l3);
const m3 = await post('/api/admin/mfa', { code: S.codes[1] }, { cookies: c3 }); ok('second recovery code signs in', m3.status === 200, String(m3.status));
const live = jar(m3, { ...c3 }); r = await get('/api/admin/me', live);
ok('fresh session works before logout', r.status === 200, String(r.status));
r = await post('/api/admin/logout', {}, { cookies: live }); ok('logout = 200', r.status === 200);
r = await get('/api/admin/me', live); ok('old session cookie is dead after logout', r.status === 401);

// ---- audit trail
const acts = new Set(d1('SELECT DISTINCT action FROM audit_log').map(x => x.action as string));
ok('audit log recorded the key events', ['login_fail', 'turnstile_fail', 'login_password_ok', 'login_ok', 'mfa_fail', 'mfa_locked', 'recovery_code_used', 'logout'].every(x => acts.has(x)), [...acts].join(','));
const pwInLog = d1('SELECT COUNT(*) AS n FROM audit_log WHERE detail LIKE ' + `'%${S.password}%'`)[0].n; ok('no password in the audit log', pwInLog === 0);

// ---- public site unaffected
r = await get('/'); ok('public home still works (200, has site header)', r.status === 200 && (await r.text()).includes('class="hdr"'));
r = await get('/projects'); ok('public /projects still works', r.status === 200);

console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
