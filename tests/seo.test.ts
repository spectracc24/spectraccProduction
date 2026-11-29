import { ok, done, d1, call, page, signIn, BASE } from './helpers.ts';
await signIn();
const text = async (p: string) => { const r = await fetch(BASE + p); return { status: r.status, type: r.headers.get('content-type') || '', body: await r.text() }; };

// ---- robots.txt
let r = await text('/robots.txt');
ok('robots.txt: served as text, keeps /admin and /api/ out, announces the sitemap', r.status === 200 && r.type.startsWith('text/plain') && /Disallow: \/admin/.test(r.body) && /Disallow: \/api\//.test(r.body) && /Sitemap: http:\/\/localhost:8810\/sitemap\.xml/.test(r.body), r.body);

// ---- sitemap: only what a visitor can open
const proj = await call('POST', '/api/admin/projects', { title: 'Peta Publik', pillar: 'Applied studies', publish_state: 'published' });
const projDraft = await call('POST', '/api/admin/projects', { title: 'Peta Draft', pillar: 'Applied studies', publish_state: 'draft' });
const projSoon = await call('POST', '/api/admin/projects', { title: 'Peta Menyusul', pillar: 'Applied studies', display_status: 'soon', publish_state: 'published' });
const cs = await call('POST', '/api/admin/cases', { title: 'Kasus Publik', pillar: 'Applied studies', context: 'c', approach: ['a'], outcome: 'o', publish_state: 'published' });
const co = await call('POST', '/api/admin/courses', { title: 'Kursus Publik', category: 'GIS', access_type: 'free', publish_state: 'published' });
const pub = await call('POST', '/api/admin/publications', { title: 'Pub Publik', type: 'Article', publish_state: 'published' });
const urls = (b: string) => Array.from(b.matchAll(/<loc>([^<]+)<\/loc>/g)).map(m => m[1].replace('http://localhost:8810', ''));
r = await text('/sitemap.xml'); let u = urls(r.body);
ok('sitemap.xml is XML', r.status === 200 && /xml/.test(r.type) && r.body.includes('<urlset'), r.type);
ok('sitemap: home, about, contact and the live section pages', ['/', '/about', '/contact', '/projects', '/case-studies', '/courses'].every(x => u.includes(x)), u.join(' '));
ok('sitemap: published items have their own address', u.includes('/projects/peta-publik') && u.includes('/case-studies/kasus-publik') && u.includes('/courses/kursus-publik'));
ok('sitemap: drafts and "Coming soon" items are never listed', !u.includes('/projects/peta-draft') && !u.includes('/projects/peta-menyusul'));
ok('sitemap: the Publications page is "soon" in the migrated settings, so it and its items are absent', !u.some(x => x.startsWith('/publications')));
ok('sitemap: redirects, admin and API paths are absent', !u.some(x => x === '/team' || x === '/find-us' || x.startsWith('/admin') || x.startsWith('/api')));
ok('sitemap: entries carry a last-modified date', /<lastmod>\d{4}-\d{2}-\d{2}/.test(r.body));
d1("UPDATE page_status SET status='live' WHERE page='publications'"); u = urls((await text('/sitemap.xml')).body);
ok('sitemap: once Publications is live, its page and published items appear', u.includes('/publications') && u.includes('/publications/pub-publik'));
d1("UPDATE page_status SET status='hidden' WHERE page='projects'"); u = urls((await text('/sitemap.xml')).body);
ok('sitemap: a hidden section and all its items disappear', !u.some(x => x.startsWith('/projects')) && u.includes('/case-studies'));
d1("UPDATE page_status SET status='live' WHERE page='projects'");
await call('PATCH', `/api/admin/cases/${cs.j.id}`, { publish_state: 'draft' }); u = urls((await text('/sitemap.xml')).body);
ok('sitemap: unpublishing removes the item at once', !u.includes('/case-studies/kasus-publik'));

// ---- the 404 page
const nf = await page('/halaman-yang-tidak-ada');
ok('unknown address: real 404 status with the site-styled "Page not found" page and a way home', nf.status === 404 && nf.html.includes('Page not found') && nf.html.includes('href="/"') && /noindex/.test(nf.html));
ok('unknown address under a section is also a 404', (await page('/projects/tidak-ada')).status === 404 && (await page('/media/tidak/ada.png')).status === 404);

// ---- clean up and restore the migrated default
for (const [b, id] of [['projects', proj.j.id], ['projects', projDraft.j.id], ['projects', projSoon.j.id], ['cases', cs.j.id], ['courses', co.j.id], ['publications', pub.j.id]] as const) await call('DELETE', `/api/admin/${b}/${id}`);
d1("UPDATE page_status SET status='soon' WHERE page='publications'");
done();
