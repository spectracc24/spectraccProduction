import { ok, done, d1, call, page, signIn, upload } from './helpers.ts';
await signIn();

for (const [m, p] of [['GET', '/api/admin/courses'], ['POST', '/api/admin/courses'], ['PUT', '/api/admin/courses/1'], ['PATCH', '/api/admin/courses/1'], ['DELETE', '/api/admin/courses/1'], ['POST', '/api/admin/courses/reorder']] as const) {
  const x = await call(m, p, {}, { auth: false }); ok(`${m} ${p} without session = 401`, x.status === 401, String(x.status));
}
ok('foreign Origin = 403', (await call('POST', '/api/admin/courses', { title: 'x' }, { origin: 'https://evil.example' })).status === 403);

// ---- validation
const base = { title: 'Kursus Uji Satu', category: 'GIS', access_type: 'free', format: 'Video', level: 'Beginner', duration: '2 jam', summary: 'Ringkasan.', description: 'Paragraf A.\n\nParagraf B.', learning_outcomes: ['Belajar X', 'Belajar Y'], audience: 'Pemula', provider: 'Spectra CC', visitors_manual: 0, buyers_manual: 0, publish_state: 'draft' };
const bad = async (n: string, patch: Record<string, unknown>, field: string, status = 400) => { const r = await call('POST', '/api/admin/courses', { ...base, ...patch }); ok(`reject: ${n}`, r.status === status && r.j.field === field, `${r.status} ${r.t}`); };
await bad('missing title', { title: '' }, 'title'); await bad('missing category', { category: '' }, 'category'); await bad('invalid access type', { access_type: 'freemium' }, 'access_type');
await bad('javascript: access link', { access_url: 'javascript:alert(1)' }, 'access_url'); await bad('garbage access link', { access_url: 'platform.com/course' }, 'access_url');
await bad('negative counter', { visitors_manual: -1 }, 'visitors_manual'); await bad('fractional counter', { buyers_manual: 1.5 }, 'buyers_manual'); await bad('text counter', { visitors_manual: 'abc' }, 'visitors_manual'); await bad('huge counter', { buyers_manual: 99999999999 }, 'buyers_manual');
await bad('summary too long', { summary: 'x'.repeat(401) }, 'summary'); await bad('too many outcomes', { learning_outcomes: Array(21).fill('x') }, 'learning_outcomes');
await bad('invalid slug', { slug: 'Has Spaces!' }, 'slug'); await bad('image never uploaded', { image_key: 'img/courses/AAAAAAAAAAAAAAAA.png' }, 'image_key');
ok('text counter "12" is accepted as 12', (await call('POST', '/api/admin/courses', { ...base, title: 'Counter Test', visitors_manual: '12' })).status === 201);

// ---- draft is private
let x = await call('POST', '/api/admin/courses', base); const c1 = x.j.id as number, slug1 = x.j.slug as string;
ok('create draft = 201, slug from title', x.status === 201 && slug1 === 'kursus-uji-satu', x.t);
let p = await page('/courses/' + slug1); ok('draft course page = 404', p.status === 404);
p = await page('/courses'); ok('draft not in the public catalog', !p.html.includes('Kursus Uji Satu'));

// ---- publish: free, no access link yet
x = await call('PATCH', `/api/admin/courses/${c1}`, { publish_state: 'published' }); ok('publish = 200', x.status === 200);
p = await page('/courses'); ok('published course is in the catalog', p.html.includes('Kursus Uji Satu') && p.html.includes('Free'));
p = await page('/courses/' + slug1);
ok('detail: sections and outcomes rendered', p.status === 200 && p.html.includes('Paragraf A.') && p.html.includes('Paragraf B.') && p.html.includes('Belajar X') && p.html.includes('Pemula'));
ok('detail: no access link shows "not currently available" (no dead button)', p.html.includes('Enrollment information is not currently available') && !p.html.includes('course-access-btn'));
ok('detail: counter is labelled as manually entered, free = Visitors', p.html.includes('entered manually') && p.html.includes('Visitors') && !p.html.includes('Buyers'));

// ---- add an external link; switch to paid
const full = (patch: Record<string, unknown>) => ({ ...base, slug: slug1, publish_state: 'published', ...patch });
x = await call('PUT', `/api/admin/courses/${c1}`, full({ access_url: 'https://learn.example.org/kursus?id=1&x=2', visitors_manual: 42 })); ok('add access link = 200', x.status === 200, x.t);
p = await page('/courses/' + slug1);
ok('detail: free course opens the external link in a new tab, safely', p.html.includes('href="https://learn.example.org/kursus?id=1&amp;x=2"') && /target="_blank"/.test(p.html) && /rel="noopener noreferrer"/.test(p.html) && p.html.includes('Access learning resource'));
ok('detail: manual visitor count shown', p.html.includes('>42<'));
x = await call('PUT', `/api/admin/courses/${c1}`, full({ access_url: 'https://learn.example.org/beli', access_type: 'paid', price: 'Rp 250.000', buyers_manual: 7 }));
p = await page('/courses/' + slug1);
ok('detail: paid course shows price, Purchase button and Buyers', p.html.includes('Rp 250.000') && p.html.includes('Access / Purchase course') && p.html.includes('Buyers') && p.html.includes('>7<'));
p = await page('/courses'); ok('catalog: paid badge and buyer count', p.html.includes('Paid') && p.html.includes('7 buyers'));

// ---- XSS
x = await call('POST', '/api/admin/courses', { ...base, title: '<img src=x onerror=alert(1)> Judul', summary: '<script>alert(2)</script>', publish_state: 'published' }); const cx = x.j.id as number, slugx = x.j.slug as string;
p = await page('/courses/' + slugx); const q = await page('/courses');
ok('markup in title/summary is escaped on detail and catalog', !p.html.includes('<img src=x onerror') && !p.html.includes('<script>alert(2)') && !q.html.includes('<script>alert(2)') && p.html.includes('&lt;img src=x onerror=alert(1)&gt;'));

// ---- slugs
x = await call('POST', '/api/admin/courses', base); ok('same title gets a unique slug (-2)', x.status === 201 && x.j.slug === 'kursus-uji-satu-2', x.t); const c2 = x.j.id as number;
x = await call('POST', '/api/admin/courses', { ...base, slug: 'kursus-uji-satu' }); ok('explicit slug already taken = 409', x.status === 409 && x.j.field === 'slug');
x = await call('PUT', `/api/admin/courses/${c2}`, { ...base, slug: 'nama-baru', publish_state: 'published' }); ok('rename slug = 200', x.status === 200);
ok('new address works, old address is gone', (await page('/courses/nama-baru')).status === 200 && (await page('/courses/kursus-uji-satu-2')).status === 404);

// ---- reorder, image
const ids = ((await call('GET', '/api/admin/courses')).j.courses as { id: number }[]).map(c => c.id), rev = [...ids].reverse();
x = await call('POST', '/api/admin/courses/reorder', { ids: rev }); ok('reorder = 200', x.status === 200, x.t);
ok('stale reorder list = 400', (await call('POST', '/api/admin/courses/reorder', { ids: ids.slice(1) })).status === 400);
const order = (await call('GET', '/api/admin/courses')).j.courses as { id: number }[]; ok('order persisted', JSON.stringify(order.map(c => c.id)) === JSON.stringify(rev));
const key = await upload('courses'); x = await call('PUT', `/api/admin/courses/${c1}`, full({ access_type: 'paid', price: 'Rp 250.000', image_key: key, access_url: 'https://learn.example.org/beli' }));
p = await page('/courses/' + slug1); ok('uploaded course image shows on the detail page', x.status === 200 && p.html.includes('/media/' + key));

// ---- unpublish / delete
x = await call('PATCH', `/api/admin/courses/${c1}`, { publish_state: 'draft' }); ok('unpublish = 200', x.status === 200);
ok('unpublished course = 404 publicly', (await page('/courses/' + slug1)).status === 404 && !(await page('/courses')).html.includes('href="/courses/kursus-uji-satu"'));
for (const id of ids.concat([c1, cx, c2])) await call('DELETE', `/api/admin/courses/${id}`);
x = await call('DELETE', `/api/admin/courses/${c1}`); ok('delete again = 404', x.status === 404);
ok('catalog shows the empty state when nothing is published', (await page('/courses')).html.includes('No courses yet'));
for (const pth of ['/admin/courses', '/admin/courses/new']) { const r = await call('GET', pth); ok(`admin page ${pth} renders`, r.status === 200 && r.t.includes('Spectra CC admin'), String(r.status)); }
const acts = new Set(d1('SELECT DISTINCT action FROM audit_log').map(r => r.action as string));
ok('audit log has course actions', ['course_create', 'course_update', 'course_publish', 'course_unpublish', 'course_reorder', 'course_delete'].every(a => acts.has(a)), [...acts].join(','));
done();
