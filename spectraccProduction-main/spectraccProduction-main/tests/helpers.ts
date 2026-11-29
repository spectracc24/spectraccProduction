// Shared helpers for CMS integration tests (Worker on :8810, mock Turnstile on :8899, admin created by scripts/create-admin.ts).
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { hotp, base32Decode } from '../lib/crypto.ts';

export const BASE = 'http://localhost:8810';
const S = JSON.parse(fs.readFileSync('/tmp/admin-secrets.json', 'utf8')) as { email: string; password: string; totp: string };
let pass = 0, fail = 0;
export const ok = (n: string, c: boolean, x = '') => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '   <-- ' + x)); };
export const done = () => { console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0); };
export const d1 = (sql: string) => JSON.parse(execFileSync('npx', ['wrangler', 'd1', 'execute', 'spectracc', '--local', '--json', '--command', sql], { encoding: 'utf8', env: { ...process.env, CI: '1' } }))[0].results as Record<string, unknown>[];
const jar = (r: Response, c: Record<string, string> = {}) => { for (const s of r.headers.getSetCookie()) { const [kv] = s.split(';'), i = kv.indexOf('='); c[kv.slice(0, i)] = kv.slice(i + 1); } return c; };
const ck = (c: Record<string, string>) => Object.entries(c).filter(([, v]) => v).map(([k, v]) => `${k}=${v}`).join('; ');
let cookies: Record<string, string> = {};
const rf = async (u: string, i: RequestInit) => { try { return await fetch(u, i); } catch { return fetch(u, i); } };   // stale keep-alive socket: the request never reached the server, retrying is safe
export async function signIn() {
  const h = { 'content-type': 'application/json', origin: BASE, 'cf-connecting-ip': '198.51.100.90' };
  const l = await fetch(BASE + '/api/admin/login', { method: 'POST', headers: h, body: JSON.stringify({ email: S.email, password: S.password, turnstileToken: 'good-token' }) });
  const c = jar(l); let m: Response = l;
  for (const off of [0, 1]) {   // a step used by an earlier run is refused on purpose (replay protection); the next step is accepted
    m = await fetch(BASE + '/api/admin/mfa', { method: 'POST', headers: { ...h, cookie: ck(c) }, body: JSON.stringify({ code: await hotp(base32Decode(S.totp), Math.floor(Date.now() / 30000) + off) }) });
    if (m.status === 200) break;
  }
  cookies = jar(m, { ...c }); ok('signed in', m.status === 200, String(m.status));
}
type Opt = { auth?: boolean; origin?: string | null; ctype?: string | null; raw?: BodyInit; ip?: string };
export async function call(method: string, path: string, body?: unknown, o: Opt = {}) {
  const h: Record<string, string> = { 'cf-connecting-ip': o.ip ?? '198.51.100.77' };
  if (o.origin !== null) h.origin = o.origin ?? BASE; if (o.ctype !== null) h['content-type'] = o.ctype ?? 'application/json'; if (o.auth !== false) h.cookie = ck(cookies);
  const r = await rf(BASE + path, { method, headers: h, body: method === 'GET' || method === 'HEAD' ? undefined : (o.raw ?? (body === undefined ? undefined : JSON.stringify(body))), redirect: 'manual' });
  const t = await r.text(); let j: Record<string, unknown> = {}; try { j = JSON.parse(t); } catch { } return { r, status: r.status, j, t };
}
export const page = async (p: string) => { const r = await rf(BASE + p, { redirect: 'manual' }); return { status: r.status, html: (await r.text()).replace(/<!-- -->/g, '') }; };   // React splits adjacent text nodes with <!-- -->; ignore those markers
export const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
export const upload = async (scope: string) => (await call('POST', '/api/admin/media?scope=' + scope, undefined, { raw: PNG as unknown as BodyInit, ctype: 'image/png' })).j.key as string;
