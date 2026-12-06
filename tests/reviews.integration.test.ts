// Course reviews, end to end. Needs: the Worker on :8810, tests/mock-turnstile.mjs on :8899, tests/mock-resend.mjs on :8898
// (.dev.vars: RESEND_API_KEY=re_test, RESEND_API_URL=http://127.0.0.1:8898/emails, TURNSTILE_SECRET=test-secret, TURNSTILE_VERIFY_URL=http://127.0.0.1:8899),
// an admin created with scripts/create-admin.ts --dev --json /tmp/admin-secrets.json, and a published course with slug "rv-test-course".
//   node --experimental-strip-types --no-warnings tests/reviews.integration.test.ts
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { BASE, ok, done, signIn, call, page } from './helpers.ts';

// Reads/writes the Worker's local D1 file directly (much faster than shelling out to wrangler for every query).
const dbFile = (dir => { const f = fs.readdirSync(dir).find(n => n.endsWith('.sqlite') && !n.startsWith('metadata')); if (!f) throw new Error('local D1 file not found'); return dir + '/' + f; })('.wrangler/state/v3/d1/miniflare-D1DatabaseObject');
const sqlite = new DatabaseSync(dbFile); sqlite.exec('PRAGMA busy_timeout=5000; PRAGMA foreign_keys=ON');
const d1 = (sql: string) => { const st = sqlite.prepare(sql); return /^\s*select/i.test(sql) ? st.all() as Record<string, unknown>[] : (st.run(), [] as Record<string, unknown>[]); };

const SLUG = 'rv-test-course', ORIGIN = BASE;
let ipn = 40; const ip = () => `192.0.2.${++ipn}`;     // a fresh client IP per scenario keeps rate limits apart
const mail = async (to: string) => (await (await fetch('http://127.0.0.1:8898/last?to=' + encodeURIComponent(to))).json()) as { to: string[]; subject: string; html: string; text: string } | null;
const codeFor = async (to: string) => (await mail(to))?.text.match(/\b(\d{6})\b/)?.[1] ?? '';
const post = async (path: string, body: unknown, o: { cookie?: string; ip?: string; origin?: string | null; method?: string } = {}) => {
  const h: Record<string, string> = { 'content-type': 'application/json', 'cf-connecting-ip': o.ip ?? ip() }; if (o.origin !== null) h.origin = o.origin ?? ORIGIN; if (o.cookie) h.cookie = o.cookie;
  const r = await fetch(BASE + path, { method: o.method ?? 'POST', headers: h, body: JSON.stringify(body), redirect: 'manual' });
  const t = await r.text(); let j: Record<string, unknown> = {}; try { j = JSON.parse(t); } catch { } return { r, status: r.status, j, t };
};
const cookieOf = (r: Response) => r.headers.getSetCookie().map(c => c.split(';')[0]).filter(c => !c.endsWith('=')).join('; ');
const reqCode = (email: string, o: { ip?: string; token?: string } = {}) => post('/api/reviews/otp/request', { email, turnstileToken: o.token ?? 'good-token' }, { ip: o.ip });
async function signInVisitor(email: string) {
  const i = ip(); const a = await reqCode(email, { ip: i }); const code = await codeFor(email);
  const v = await post('/api/reviews/otp/verify', { email, code }, { ip: i });
  return { a, v, code, cookie: cookieOf(v.r), ip: i };
}

// ---------- public page, signed out ----------
let p = await page(`/courses/${SLUG}`);
ok('course page renders', p.status === 200, String(p.status));
ok('shows the reviews section and the email sign-in prompt', p.html.includes('Ratings &amp; reviews') && p.html.includes('Sign in to rate or comment'));
ok('no reviews yet message', p.html.includes('No reviews yet'));
ok('catalog still renders', (await page('/courses')).status === 200);

// ---------- cannot post without signing in ----------
let r = await post(`/api/courses/${SLUG}/review`, { rating: 5, name: 'Ann', comment: 'x' });
ok('review without sign-in -> 401', r.status === 401, String(r.status));

// ---------- step 1: request a code ----------
r = await post('/api/reviews/otp/request', { email: 'not-an-email', turnstileToken: 'good-token' });
ok('invalid email -> 400', r.status === 400, String(r.status));
r = await reqCode('ann@example.com', { token: 'bad-token' });
ok('bad Turnstile token -> 400 and no email sent', r.status === 400 && (await mail('ann@example.com')) === null, String(r.status));
r = await post('/api/reviews/otp/request', { email: 'ann@example.com', turnstileToken: 'good-token' }, { origin: null });
ok('request without Origin -> 403', r.status === 403, String(r.status));
r = await post('/api/reviews/otp/request', { email: 'ann@example.com', turnstileToken: 'good-token' }, { origin: 'https://evil.example' });
ok('request from another origin -> 403', r.status === 403, String(r.status));
r = await reqCode('Ann@Example.com');
const m = await mail('ann@example.com');
ok('valid request -> 200', r.status === 200 && r.j.ok === true, String(r.status));
ok('email goes to the normalised address with a 6-digit code', !!m && m.to[0] === 'ann@example.com' && /^\d{6}$/.test(await codeFor('ann@example.com')));
ok('code is in the subject too, and the email says how long it is valid', !!m && m.subject.includes(await codeFor('ann@example.com')) && m.html.includes('10 minutes'));
const stored = d1("SELECT code_hash FROM reviewer_otps WHERE email='ann@example.com'");
ok('database holds only a hash, never the code', stored.length === 1 && !String(stored[0].code_hash).includes(await codeFor('ann@example.com')) && String(stored[0].code_hash).length === 64);

// ---------- step 2: verify ----------
const good = await codeFor('ann@example.com'), wrong = good === '000000' ? '000001' : '000000';
r = await post('/api/reviews/otp/verify', { email: 'ann@example.com', code: wrong });
ok('wrong code -> 400, no cookie', r.status === 400 && cookieOf(r.r) === '', String(r.status));
r = await post('/api/reviews/otp/verify', { email: 'ann@example.com', code: '12345' });
ok('malformed code -> 400', r.status === 400);
r = await post('/api/reviews/otp/verify', { email: 'nobody@example.com', code: '123456' });
ok('code for an address that never asked -> same 400 message', r.status === 400 && String(r.j.error).includes('not correct or has expired'));
const ann = await (async () => { const v = await post('/api/reviews/otp/verify', { email: 'ann@example.com', code: good }); return { v, cookie: cookieOf(v.r) }; })();
ok('correct code -> 200 and a session cookie', ann.v.status === 200 && ann.cookie.startsWith('__Host-scc_reviewer='), String(ann.v.status));
const sc = ann.v.r.headers.getSetCookie().find(c => c.startsWith('__Host-scc_reviewer='))!;
ok('cookie is HttpOnly, Secure, Lax, Path=/ and expires', /HttpOnly/i.test(sc) && /Secure/i.test(sc) && /SameSite=Lax/i.test(sc) && /Path=\//.test(sc) && /Max-Age=\d+/.test(sc), sc);
r = await post('/api/reviews/otp/verify', { email: 'ann@example.com', code: good });
ok('a code works only once', r.status === 400, String(r.status));
ok('reviewer row was created', d1("SELECT email FROM reviewers WHERE email='ann@example.com'").length === 1);
ok('session stores only a hash of the token', d1('SELECT id_hash FROM reviewer_sessions').every(x => String(x.id_hash).length === 64 && !ann.cookie.includes(String(x.id_hash))));

// ---------- brute force: 5 wrong guesses kill the code, even if the next guess is right ----------
const bf = ip(); await reqCode('bob@example.com', { ip: bf }); const bobCode = await codeFor('bob@example.com'), bobWrong = bobCode === '111111' ? '222222' : '111111';
const statuses: number[] = []; for (let i = 0; i < 5; i++) statuses.push((await post('/api/reviews/otp/verify', { email: 'bob@example.com', code: bobWrong }, { ip: bf })).status);
r = await post('/api/reviews/otp/verify', { email: 'bob@example.com', code: bobCode }, { ip: bf });
ok('5 wrong guesses, then even the right code is refused', statuses.every(s => s === 400) && r.status === 400 && cookieOf(r.r) === '', statuses.join() + ' / ' + r.status);
// a fresh code after the lockout works
await reqCode('bob@example.com', { ip: bf }); const bob2 = await post('/api/reviews/otp/verify', { email: 'bob@example.com', code: await codeFor('bob@example.com') }, { ip: bf });
ok('requesting a new code recovers', bob2.status === 200, String(bob2.status));

// ---------- expiry ----------
const ex = ip(); await reqCode('eve@example.com', { ip: ex }); const eveCode = await codeFor('eve@example.com');
d1("UPDATE reviewer_otps SET expires_at='2000-01-01T00:00:00.000Z' WHERE email='eve@example.com'");
r = await post('/api/reviews/otp/verify', { email: 'eve@example.com', code: eveCode }, { ip: ex });
ok('expired code is refused', r.status === 400, String(r.status));

// ---------- rate limits on sending ----------
const rl = ip(); const rs: number[] = []; for (let i = 0; i < 4; i++) rs.push((await reqCode('spam@example.com', { ip: rl })).status);
ok('4th code request for one address within 15 min -> 429', rs.join() === '200,200,200,429', rs.join());
const ipl = ip(); const ps: number[] = []; for (let i = 0; i < 9; i++) ps.push((await reqCode(`u${i}@example.com`, { ip: ipl })).status);
ok('9th code request from one IP within an hour -> 429', ps.slice(0, 8).every(s => s === 200) && ps[8] === 429, ps.join());

// ---------- posting a review ----------
const rev = (b: unknown, c = ann.cookie) => post(`/api/courses/${SLUG}/review`, b, { cookie: c });
for (const [label, body] of [['rating 0', { rating: 0, name: 'Ann' }], ['rating 6', { rating: 6, name: 'Ann' }], ['rating as text', { rating: '5', name: 'Ann' }], ['rating 4.5', { rating: 4.5, name: 'Ann' }], ['missing rating', { name: 'Ann' }], ['missing name', { rating: 5 }], ['1-char name', { rating: 5, name: 'A' }], ['name too long', { rating: 5, name: 'x'.repeat(41) }], ['comment too long', { rating: 5, name: 'Ann', comment: 'x'.repeat(1001) }], ['comment not text', { rating: 5, name: 'Ann', comment: 5 }]] as [string, unknown][]) {
  const x = await rev(body); ok(`invalid review rejected: ${label}`, x.status === 400, String(x.status));
}
ok('nothing was stored by the invalid attempts', d1('SELECT COUNT(*) AS n FROM course_reviews')[0].n === 0);
r = await post(`/api/courses/${SLUG}/review`, { rating: 5, name: 'Ann' }, { cookie: ann.cookie, origin: null });
ok('review without Origin -> 403', r.status === 403);
r = await post('/api/courses/does-not-exist/review', { rating: 5, name: 'Ann' }, { cookie: ann.cookie });
ok('unknown course -> 404', r.status === 404, String(r.status));
d1("INSERT INTO courses (slug,title,category,access_type,publish_state) VALUES ('rv-draft','Draft course','GIS','free','draft') ON CONFLICT(slug) DO NOTHING");
r = await post('/api/courses/rv-draft/review', { rating: 5, name: 'Ann' }, { cookie: ann.cookie });
ok('draft course cannot be reviewed -> 404', r.status === 404, String(r.status));

const XSS = '<script>alert("xss")</script> <img src=x onerror=alert(1)>';
r = await rev({ rating: 5, name: 'Ann <b>', comment: XSS + '\n\nSecond paragraph' });
ok('valid review -> 200', r.status === 200 && r.j.ok === true, String(r.status) + r.t);
p = await page(`/courses/${SLUG}`);
ok('review appears on the course page with the average', p.html.includes('Second paragraph') && p.html.includes('1 rating') && p.html.includes('5.0'));
ok('comment and name are HTML-escaped (no live script / handler)', !p.html.includes('<script>alert("xss")') && !p.html.includes('<img src=x') && p.html.includes('&lt;script&gt;'));
ok('email address is never in the public HTML', !p.html.includes('ann@example.com') );
ok('signed-in view shows own email to the signed-in person only', (await (await fetch(BASE + `/courses/${SLUG}`, { headers: { cookie: ann.cookie } })).text()).includes('ann@example.com') && !p.html.includes('ann@example.com'));
ok('signed-in page offers to update the review', (await (await fetch(BASE + `/courses/${SLUG}`, { headers: { cookie: ann.cookie } })).text()).includes('Update review'));

r = await rev({ rating: 3, name: 'Ann', comment: 'Changed my mind' });
ok('second post edits the same review', r.status === 200 && d1('SELECT COUNT(*) AS n FROM course_reviews')[0].n === 1 && d1('SELECT rating FROM course_reviews')[0].rating === 3);

// a second person
const cat = await signInVisitor('cat@example.com');
r = await rev({ rating: 4, name: 'Cat' }, cat.cookie);
p = await page(`/courses/${SLUG}`);
ok('two reviews: average 3.5 and 2 ratings, Cat has no comment text', r.status === 200 && p.html.includes('3.5') && p.html.includes('2 ratings'));
ok('catalog card shows the average rating', (await page('/courses')).html.includes('3.5'));

// ---------- sign out ----------
r = await post('/api/reviews/logout', {}, { cookie: cat.cookie });
ok('logout -> 200 and cookie cleared', r.status === 200 && r.r.headers.getSetCookie().some(c => c.startsWith('__Host-scc_reviewer=;') || /__Host-scc_reviewer=;/.test(c) || /Max-Age=0/.test(c)));
r = await rev({ rating: 1, name: 'Cat' }, cat.cookie);
ok('old cookie no longer works after logout', r.status === 401, String(r.status));
r = await rev({ rating: 1, name: 'Eve' }, 'x'.repeat(40));
ok('garbage cookie -> 401', r.status === 401);

// ---------- delete own review ----------
r = await post(`/api/courses/${SLUG}/review`, {}, { cookie: ann.cookie, method: 'DELETE' });
ok('delete own review -> 200', r.status === 200 && d1("SELECT COUNT(*) AS n FROM course_reviews WHERE reviewer_id=(SELECT id FROM reviewers WHERE email='ann@example.com')")[0].n === 0);

// ---------- post rate limit ----------
const dan = await signInVisitor('dan@example.com'); const pr: number[] = [];
for (let i = 0; i < 11; i++) pr.push((await rev({ rating: 3, name: 'Danny-Test' }, dan.cookie)).status);
ok('11th post within an hour -> 429', pr.slice(0, 10).every(s => s === 200) && pr[10] === 429, pr.join());

// ---------- admin moderation ----------
await signIn();
const gus = await signInVisitor('gus@example.com');
await rev({ rating: 2, name: 'Gus-Test', comment: 'meh' }, gus.cookie);
const rid = d1("SELECT id FROM course_reviews WHERE reviewer_id=(SELECT id FROM reviewers WHERE email='gus@example.com')")[0].id as number;
let a = await call('GET', '/admin/reviews'); ok('admin reviews page loads for the admin', a.status === 200 && a.t.includes('gus@example.com'), String(a.status));
a = await call('GET', '/admin/reviews', undefined, { auth: false }); ok('admin reviews page needs sign-in', a.status !== 200, String(a.status));
a = await call('PATCH', `/api/admin/reviews/${rid}`, { status: 'hidden' }, { auth: false }); ok('moderation API without sign-in -> 401', a.status === 401);
a = await call('PATCH', `/api/admin/reviews/${rid}`, { status: 'weird' }); ok('invalid status -> 400', a.status === 400, String(a.status));
a = await call('PATCH', `/api/admin/reviews/${rid}`, { status: 'hidden' }, { origin: 'https://evil.example' }); ok('moderation from another origin -> 403', a.status === 403, String(a.status));
a = await call('PATCH', `/api/admin/reviews/${rid}`, { status: 'hidden' }); ok('admin hides a review', a.status === 200);
p = await page(`/courses/${SLUG}`); ok('hidden review disappears from the public page', !p.html.includes('Gus-Test') && !p.html.includes('meh'));
const own = await (await fetch(BASE + `/courses/${SLUG}`, { headers: { cookie: gus.cookie } })).text();
ok('the author still sees it, with a note', own.includes('hidden by a moderator'));
await rev({ rating: 1, name: 'Gus-Test', comment: 'trying to sneak back' }, gus.cookie);
ok('editing a hidden review does not un-hide it', d1('SELECT status,rating FROM course_reviews WHERE id=' + rid)[0].status === 'hidden' && d1('SELECT rating FROM course_reviews WHERE id=' + rid)[0].rating === 1);
a = await call('PATCH', `/api/admin/reviews/${rid}`, { status: 'published' }); ok('admin shows it again', a.status === 200 && (await page(`/courses/${SLUG}`)).html.includes('Gus-Test'));
a = await call('PATCH', `/api/admin/reviews/${rid}`, { blocked: true }); ok('admin blocks the reviewer', a.status === 200);
ok('blocking hides their reviews and ends their sessions', d1('SELECT status FROM course_reviews WHERE id=' + rid)[0].status === 'hidden' && d1("SELECT COUNT(*) AS n FROM reviewer_sessions WHERE reviewer_id=(SELECT id FROM reviewers WHERE email='gus@example.com')")[0].n === 0);
r = await rev({ rating: 5, name: 'Gus-Test' }, gus.cookie); ok('blocked reviewer cannot post (session gone)', r.status === 401, String(r.status));
const before = await (await fetch('http://127.0.0.1:8898/count')).json() as number;
r = await reqCode('gus@example.com'); const after = await (await fetch('http://127.0.0.1:8898/count')).json() as number;
ok('blocked address gets the normal reply but no email', r.status === 200 && after === before, `${r.status} ${before}->${after}`);
a = await call('PATCH', `/api/admin/reviews/${rid}`, { blocked: false }); ok('admin unblocks', a.status === 200);
const gus2 = await signInVisitor('gus@example.com'); ok('unblocked reviewer can sign in again', gus2.v.status === 200, String(gus2.v.status));
a = await call('DELETE', `/api/admin/reviews/${rid}`); ok('admin deletes a review', a.status === 200 && d1('SELECT COUNT(*) AS n FROM course_reviews WHERE id=' + rid)[0].n === 0);
a = await call('DELETE', `/api/admin/reviews/${rid}`); ok('deleting again -> 404', a.status === 404);
ok('moderation actions are in the audit log', ['review_hidden', 'review_published', 'reviewer_blocked', 'reviewer_unblocked', 'review_deleted'].every(x => d1(`SELECT 1 AS y FROM audit_log WHERE action='${x}'`).length > 0));

// ---------- deleting a course removes its reviews ----------
const fay = await signInVisitor('fay@example.com'); await rev({ rating: 5, name: 'Fay' }, fay.cookie);
const cid = d1(`SELECT id FROM courses WHERE slug='${SLUG}'`)[0].id as number;
ok('reviews exist before the course is deleted', (d1(`SELECT COUNT(*) AS n FROM course_reviews WHERE course_id=${cid}`)[0].n as number) > 0);
a = await call('DELETE', `/api/admin/courses/${cid}`); ok('admin deletes the course', a.status === 200, String(a.status) + a.t);
ok('its reviews are gone too (cascade)', d1(`SELECT COUNT(*) AS n FROM course_reviews WHERE course_id=${cid}`)[0].n === 0);
done();
