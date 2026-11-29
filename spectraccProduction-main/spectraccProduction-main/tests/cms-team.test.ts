// Run with the Worker on :8810 and tests/mock-turnstile.mjs on :8899, after resetting the admin (see docs/AUTH.md):
//   node --experimental-strip-types --no-warnings tests/cms-team.test.ts
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { hotp, base32Decode } from '../lib/crypto.ts';

const BASE = 'http://localhost:8810', S = JSON.parse(fs.readFileSync('/tmp/admin-secrets.json', 'utf8')) as { email: string; password: string; totp: string };
let pass = 0, fail = 0; const ok = (n: string, c: boolean, x = '') => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '   <-- ' + x)); };
const d1 = (sql: string) => JSON.parse(execFileSync('npx', ['wrangler', 'd1', 'execute', 'spectracc', '--local', '--json', '--command', sql], { encoding: 'utf8', env: { ...process.env, CI: '1' } }))[0].results as Record<string, unknown>[];
const jar = (r: Response, c: Record<string, string> = {}) => { for (const s of r.headers.getSetCookie()) { const [kv] = s.split(';'), i = kv.indexOf('='); c[kv.slice(0, i)] = kv.slice(i + 1); } return c; };
const ck = (c: Record<string, string>) => Object.entries(c).filter(([, v]) => v).map(([k, v]) => `${k}=${v}`).join('; ');
let cookies: Record<string, string> = {};
type Opt = { auth?: boolean; origin?: string | null; ctype?: string | null; raw?: BodyInit; ip?: string };
async function call(method: string, path: string, body?: unknown, o: Opt = {}) {
  const h: Record<string, string> = { 'cf-connecting-ip': o.ip ?? '198.51.100.77' };
  if (o.origin !== null) h.origin = o.origin ?? BASE; if (o.ctype !== null) h['content-type'] = o.ctype ?? 'application/json'; if (o.auth !== false) h.cookie = ck(cookies);
  const r = await fetch(BASE + path, { method, headers: h, body: method === 'GET' || method === 'HEAD' ? undefined : (o.raw ?? (body === undefined ? undefined : JSON.stringify(body))), redirect: 'manual' });
  const t = await r.text(); let j: Record<string, unknown> = {}; try { j = JSON.parse(t); } catch { } return { r, status: r.status, j, t };
}
const page = async (p: string) => (await fetch(BASE + p)).text();

// ---- sign in once (TOTP), reuse the session for everything below
{
  const l = await fetch(BASE + '/api/admin/login', { method: 'POST', headers: { 'content-type': 'application/json', origin: BASE, 'cf-connecting-ip': '198.51.100.90' }, body: JSON.stringify({ email: S.email, password: S.password, turnstileToken: 'good-token' }) });
  const c = jar(l); let m: Response = l;
  for (const off of [0, 1]) {   // a code from a step already used (e.g. by a previous run) is refused on purpose; the next step is accepted
    const code = await hotp(base32Decode(S.totp), Math.floor(Date.now() / 30000) + off);
    m = await fetch(BASE + '/api/admin/mfa', { method: 'POST', headers: { 'content-type': 'application/json', origin: BASE, cookie: ck(c), 'cf-connecting-ip': '198.51.100.90' }, body: JSON.stringify({ code }) });
    if (m.status === 200) break;
  }
  cookies = jar(m, { ...c }); ok('signed in for the CMS tests', m.status === 200, String(m.status));
}

// ---- every admin API is closed without a session
for (const [m, p] of [['GET', '/api/admin/team'], ['POST', '/api/admin/team'], ['PUT', '/api/admin/team/1'], ['PATCH', '/api/admin/team/1'], ['DELETE', '/api/admin/team/1'], ['POST', '/api/admin/team/reorder'], ['GET', '/api/admin/disciplines'], ['POST', '/api/admin/disciplines'], ['PUT', '/api/admin/disciplines/1'], ['DELETE', '/api/admin/disciplines/1'], ['POST', '/api/admin/disciplines/reorder'], ['POST', '/api/admin/media?scope=team']] as const) {
  const x = await call(m, p, {}, { auth: false, ctype: p.includes('media') ? 'image/png' : undefined }); ok(`${m} ${p} without session = 401`, x.status === 401, String(x.status));
}
for (const p of ['/admin/team', '/admin/team/new', '/admin/disciplines']) { const x = await call('GET', p, undefined, { auth: false }); ok(`GET ${p} without session redirects`, x.status === 307, String(x.status)); }
ok('CSRF: foreign Origin on a write = 403', (await call('POST', '/api/admin/team', { name: 'x' }, { origin: 'https://evil.example' })).status === 403);
ok('CSRF: write without Origin = 403', (await call('POST', '/api/admin/team', { name: 'x' }, { origin: null })).status === 403);
ok('write with non-JSON content-type = 403', (await call('POST', '/api/admin/team', undefined, { ctype: 'text/plain', raw: 'name=x' })).status === 403);

// ---- disciplines
let x = await call('POST', '/api/admin/disciplines', { name: 'Peatland science', description: 'Peat <b>carbon</b>' }); const disc1 = x.j.id as number;
ok('create discipline = 201', x.status === 201 && Number.isInteger(disc1), x.t);
x = await call('POST', '/api/admin/disciplines', { name: 'peatland SCIENCE' }); ok('duplicate name (case-insensitive) = 409', x.status === 409);
x = await call('POST', '/api/admin/disciplines', { name: '' }); ok('empty discipline name = 400', x.status === 400 && x.j.field === 'name');
x = await call('POST', '/api/admin/disciplines', { name: 'Mangrove ecology' }); const disc2 = x.j.id as number;
x = await call('PUT', `/api/admin/disciplines/${disc2}`, { name: 'Mangrove ecosystems', description: 'Coastal' }); ok('rename discipline', x.status === 200);
x = await call('PUT', '/api/admin/disciplines/999999', { name: 'Nope' }); ok('update unknown discipline = 404', x.status === 404);
let all = (await call('GET', '/api/admin/disciplines')).j.disciplines as { id: number }[]; ok('discipline list contains the new ones', all.some(d => d.id === disc1) && all.some(d => d.id === disc2));

// ---- validation (server side, whatever the browser sends)
const base = { grp: 'expert', name: 'Dr Uji Satu', role: 'Hydrologist', bio: 'Bio satu.\n\nParagraf dua.', education: ['PhD Uji'], experience: ['10 tahun'], tags: ['gis'], publish_state: 'draft', discipline_ids: [disc1, disc2] };
const bad = async (n: string, patch: Record<string, unknown>, field?: string) => { const r = await call('POST', '/api/admin/team', { ...base, ...patch }); ok(`reject: ${n}`, r.status === 400 && (!field || r.j.field === field), `${r.status} ${r.t}`); };
await bad('missing name', { name: '' }, 'name'); await bad('name too long', { name: 'x'.repeat(121) }, 'name'); await bad('invalid group', { grp: 'boss' }, 'grp'); await bad('invalid publish_state', { publish_state: 'live' }, 'publish_state');
await bad('javascript: link', { linkedin: 'javascript:alert(1)' }, 'linkedin'); await bad('data: link', { website: 'data:text/html,<script>1</script>' }, 'website'); await bad('ftp link', { orcid: 'ftp://x.org/a' }, 'orcid'); await bad('garbage link', { scholar: 'not a url' }, 'scholar');
await bad('invalid email', { email: 'nope' }, 'email'); await bad('bio not text', { bio: 123 }, 'bio'); await bad('bio too long', { bio: 'x'.repeat(4001) }, 'bio'); await bad('too many education items', { education: Array(31).fill('x') }, 'education');
await bad('unknown discipline id', { discipline_ids: [999999] }, 'discipline_ids'); await bad('non-integer discipline id', { discipline_ids: ['1; DROP TABLE team_members'] }, 'discipline_ids');
await bad('photo key path traversal', { photo_key: 'img/team/../../x.png' }, 'photo_key'); await bad('photo key never uploaded', { photo_key: 'img/team/AAAAAAAAAAAAAAAA.png' }, 'photo_key');
x = await call('POST', '/api/admin/team', undefined, { raw: '{not json' }); ok('invalid JSON = 400', x.status === 400);
x = await call('POST', '/api/admin/team', [1, 2]); ok('array body = 400', x.status === 400);
x = await call('PUT', '/api/admin/team/abc', base); ok('non-numeric id = 404', x.status === 404);
x = await call('PUT', '/api/admin/team/999999', base); ok('update unknown member = 404', x.status === 404);

// ---- create / read back / draft is private / publish / unpublish
x = await call('POST', '/api/admin/team', { ...base, linkedin: 'https://www.linkedin.com/in/uji', email: 'uji@example.org' }); const m1 = x.j.id as number;
ok('create expert (draft) = 201 with id and slug', x.status === 201 && !!m1 && x.j.slug === 'dr-uji-satu', x.t);
x = await call('GET', `/api/admin/team/${m1}`); ok('read back: fields, lists and disciplines persisted', x.status === 200 && x.j.name === 'Dr Uji Satu' && x.j.education === '["PhD Uji"]' && (x.j.discipline_ids as number[]).length === 2 && x.j.publish_state === 'draft', x.t);
let html = await page('/about'); ok('draft is NOT on the public About page', !html.includes('Dr Uji Satu'));
x = await call('PATCH', `/api/admin/team/${m1}`, { publish_state: 'published' }); ok('publish = 200', x.status === 200);
html = await page('/about'); ok('published profile appears on About with both discipline chips', html.includes('Dr Uji Satu') && html.includes('Peatland science') && html.includes('Mangrove ecosystems'));
ok('discipline network includes the new disciplines', (html.match(/aria-label="Peatland science"/g) || []).length >= 1);
x = await call('PATCH', `/api/admin/team/${m1}`, { publish_state: 'draft' }); ok('unpublish = 200', x.status === 200);
html = await page('/about'); ok('unpublished profile disappears from About', !html.includes('Dr Uji Satu'));
x = await call('PATCH', `/api/admin/team/${m1}`, { publish_state: 'maybe' }); ok('invalid state on PATCH = 400', x.status === 400);

// ---- XSS: markup in names is shown as text, never executed
x = await call('POST', '/api/admin/team', { ...base, name: '<script>alert(1)</script> Uji Dua', publish_state: 'published', discipline_ids: [] }); const m2 = x.j.id as number;
html = await page('/about'); ok('script tag in a name is escaped on the public page', !html.includes('<script>alert(1)</script>') && html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));

// ---- reorder
x = await call('POST', '/api/admin/team', { ...base, name: 'Uji Tiga', publish_state: 'published', discipline_ids: [] }); const m3 = x.j.id as number;
await call('PATCH', `/api/admin/team/${m1}`, { publish_state: 'published' });
const experts = ((await call('GET', '/api/admin/team')).j.members as { id: number; grp: string }[]).filter(m => m.grp === 'expert').map(m => m.id);
const rev = [...experts].reverse();
x = await call('POST', '/api/admin/team/reorder', { grp: 'expert', ids: rev }); ok('reorder = 200', x.status === 200, x.t);
html = await page('/about'); const iA = html.indexOf('Dr Uji Satu'), iB = html.indexOf('Uji Tiga');
ok('public order follows the new order', rev.indexOf(m1) < rev.indexOf(m3) ? iA < iB : iB < iA, `${iA} ${iB}`);
x = await call('POST', '/api/admin/team/reorder', { grp: 'expert', ids: experts.slice(1) }); ok('reorder with a stale/incomplete list = 400', x.status === 400);
x = await call('POST', '/api/admin/team/reorder', { grp: 'management', ids: [m1] }); ok('reorder with ids from another group = 400', x.status === 400);

// ---- media upload (R2)
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
const WEBP = Buffer.concat([Buffer.from('RIFF'), Buffer.from([0x24, 0, 0, 0]), Buffer.from('WEBPVP8 '), Buffer.alloc(32)]);
const up = (type: string | null, body: Uint8Array, q = 'team') => call('POST', '/api/admin/media?scope=' + q, undefined, { raw: body as unknown as BodyInit, ctype: type });
x = await up('image/png', PNG); const key = x.j.key as string; ok('upload PNG = 201 with a random key under img/team/', x.status === 201 && /^img\/team\/[A-Za-z0-9_-]{16,}\.png$/.test(key), x.t);
x = await up('image/webp', WEBP); ok('upload WebP = 201', x.status === 201);
x = await up('image/png', Buffer.from('<html><script>alert(1)</script></html>')); ok('HTML disguised as PNG = 400 (signature check)', x.status === 400, x.t);
x = await up('text/html', Buffer.from('<html></html>')); ok('text/html upload = 415', x.status === 415);
x = await up('image/svg+xml', Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>1</script></svg>')); ok('SVG upload = 415 (scripts could hide in SVG)', x.status === 415);
x = await up(null, PNG); ok('upload without content-type = 415', x.status === 415);
x = await up('image/png', PNG, '../../etc'); ok('bad scope = 400', x.status === 400);
x = await up('image/png', Buffer.concat([PNG, Buffer.alloc(1_600_000)])); ok('image over the size limit = 413', x.status === 413, String(x.status));
x = await up('image/png', Buffer.alloc(0)); ok('empty upload = 400', x.status === 400);
x = await call('POST', '/api/admin/media?scope=team', undefined, { raw: PNG as unknown as BodyInit, ctype: 'image/png', origin: 'https://evil.example' }); ok('upload from a foreign Origin = 403', x.status === 403);
const g = await fetch(BASE + '/media/' + key); ok('GET /media/<key> = 200, image/png, nosniff, sandbox CSP, long cache', g.status === 200 && g.headers.get('content-type') === 'image/png' && g.headers.get('x-content-type-options') === 'nosniff' && /sandbox/.test(g.headers.get('content-security-policy') || '') && /immutable/.test(g.headers.get('cache-control') || ''), `${g.status} ${g.headers.get('content-type')}`);
ok('served bytes equal the uploaded bytes', Buffer.from(await g.arrayBuffer()).equals(PNG));
ok('GET /media/other/path = 404', (await fetch(BASE + '/media/other/path.png')).status === 404);
ok('media row recorded in D1', d1(`SELECT bytes FROM media WHERE key='${key}'`)[0]?.bytes === PNG.length);

// ---- attach the photo, see it publicly; then delete
x = await call('PUT', `/api/admin/team/${m3}`, { ...base, name: 'Uji Tiga', publish_state: 'published', photo_key: key, discipline_ids: [] }); ok('set photo on member = 200', x.status === 200, x.t);
html = await page('/about'); ok('public About shows the uploaded photo URL', html.includes('/media/' + key));
x = await call('DELETE', `/api/admin/disciplines/${disc1}`); ok('delete discipline = 200', x.status === 200);
x = await call('GET', `/api/admin/team/${m1}`); ok('deleting a discipline removes it from members (cascade)', (x.j.discipline_ids as number[]).length === 1);
for (const id of [m1, m2, m3]) { x = await call('DELETE', `/api/admin/team/${id}`); ok(`delete member ${id} = 200`, x.status === 200); }
x = await call('DELETE', `/api/admin/team/${m1}`); ok('delete again = 404', x.status === 404);
await call('DELETE', `/api/admin/disciplines/${disc2}`);
html = await page('/about'); ok('deleted members are gone from the public page', !html.includes('Dr Uji Satu') && !html.includes('Uji Tiga'));

// ---- admin pages render for a signed-in admin, and the audit log records the work
for (const p of ['/admin/team', '/admin/team/new?grp=management', '/admin/disciplines']) { const r = await call('GET', p); ok(`admin page ${p} renders`, r.status === 200 && r.t.includes('Spectra CC admin'), String(r.status)); }
const acts = new Set(d1('SELECT DISTINCT action FROM audit_log').map(r => r.action as string));
ok('audit log has content actions', ['team_create', 'team_update', 'team_publish', 'team_unpublish', 'team_reorder', 'team_delete', 'discipline_create', 'discipline_delete', 'media_upload'].every(a => acts.has(a)), [...acts].join(','));
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
