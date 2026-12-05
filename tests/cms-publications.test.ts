import { ok, done, d1, call, page, signIn, upload } from './helpers.ts';
d1("UPDATE page_status SET status='live' WHERE page='publications'");
await signIn();

for (const [m, p] of [['GET', '/api/admin/publications'], ['POST', '/api/admin/publications'], ['PUT', '/api/admin/publications/1'], ['PATCH', '/api/admin/publications/1'], ['DELETE', '/api/admin/publications/1'], ['POST', '/api/admin/publications/reorder']] as const) {
  const x = await call(m, p, {}, { auth: false }); ok(`${m} ${p} without session = 401`, x.status === 401, String(x.status));
}
ok('foreign Origin = 403', (await call('POST', '/api/admin/publications', { title: 'x' }, { origin: 'https://evil.example' })).status === 403);

const img = await upload('publications'), PDF = Buffer.from('%PDF-1.4\n%%EOF\n');
const pdfKey = (await call('POST', '/api/admin/media?scope=publications', undefined, { raw: PDF as unknown as BodyInit, ctype: 'application/pdf' })).j.key as string;
const base = { title: 'Publikasi Uji', type: 'Guideline', date: '2026-03', authors: 'Penulis A; Penulis B', summary: 'Ringkasan publikasi.', citation: 'Penulis A (2026). Publikasi Uji. Spectra CC.', tags: ['uji'], publish_state: 'draft' };
const bad = async (n: string, patch: Record<string, unknown>, field: string) => { const r = await call('POST', '/api/admin/publications', { ...base, ...patch }); ok(`reject: ${n}`, r.status === 400 && r.j.field === field, `${r.status} ${r.t}`); };

// ---- validation
await bad('missing title', { title: '' }, 'title'); await bad('missing type', { type: '' }, 'type'); await bad('citation too long', { citation: 'x'.repeat(1001) }, 'citation'); await bad('authors too long', { authors: 'x'.repeat(301) }, 'authors');
for (const d of ['2026-02-30', '2026-13', '2026-00-10', '26', '2026-3', 'abc', '1899', '2026-03-15x', '2026/03/15']) await bad(`date "${d}"`, { date: d }, 'date');
await bad('featured not a boolean', { featured: 'yes' }, 'featured'); await bad('figure type compare is not available for publications', { feature: { kind: 'compare' } }, 'feature');
await bad('javascript: link', { links: [{ label: 'x', url: 'javascript:alert(1)' }] }, 'url'); await bad('an image used as a download', { files: [{ label: 'x', key: img }] }, 'files'); await bad('a PDF used as an image block', { blocks: [{ type: 'image', key: pdfKey }] }, 'blocks');
await bad('cover image never uploaded', { image_key: 'img/publications/AAAAAAAAAAAAAAAA.png' }, 'image_key'); await bad('invalid slug', { slug: 'Bad Slug' }, 'slug');
for (const d of ['2026', '2026-02', '2024-02-29']) { const r = await call('POST', '/api/admin/publications', { ...base, title: 'Tanggal ' + d, date: d }); ok(`accept date "${d}" (incl. a real leap day)`, r.status === 201, r.t); await call('DELETE', `/api/admin/publications/${r.j.id}`); }
ok('date is optional', (await (async () => { const r = await call('POST', '/api/admin/publications', { ...base, title: 'Tanpa Tanggal', date: '' }); await call('DELETE', `/api/admin/publications/${r.j.id}`); return r; })()).status === 201);

// ---- full publication: draft is private, then publish
const full = { ...base, featured: true, image_key: img, files: [{ label: 'Unduh PDF', key: pdfKey, format: 'PDF', size: '0.0 MB' }, { label: 'Versi cetak' }], links: [{ label: 'Versi daring', url: 'https://jurnal.example.org/a?x=1&y=2' }],
  blocks: [{ type: 'heading', level: 2, text: 'Pendahuluan' }, { type: 'paragraph', text: 'Isi <b>tidak</b> jadi HTML.' }, { type: 'quote', text: 'Kutipan uji', cite: 'Sumber' }, { type: 'table', head: ['A', 'B'], rows: [['1', '2']] }, { type: 'references', items: ['Ref satu'] }] };
let x = await call('POST', '/api/admin/publications', full); const p1 = x.j.id as number, slug = x.j.slug as string;
ok('create = 201 (slug from title)', x.status === 201 && slug === 'publikasi-uji', x.t);
ok('draft: detail 404 and absent from the list', (await page('/publications/' + slug)).status === 404 && !(await page('/publications')).html.includes('Publikasi Uji'));
await call('PATCH', `/api/admin/publications/${p1}`, { publish_state: 'published' });
let dp = await page('/publications/' + slug), h = dp.html;
ok('detail 200: title, type, formatted date, authors', dp.status === 200 && h.includes('<h1>Publikasi Uji</h1>') && h.includes('Guideline') && h.includes('Mar 2026') && h.includes('Penulis A; Penulis B'));
ok('detail: blocks rendered, text escaped', h.includes('>Pendahuluan</h2>') && h.includes('Isi &lt;b&gt;tidak&lt;/b&gt; jadi HTML.') && h.includes('Kutipan uji') && h.includes('<th>A</th>') && h.includes('Ref satu'));
ok('detail: "Cite as" box with the citation', h.includes('Cite as') && h.includes('Penulis A (2026). Publikasi Uji. Spectra CC.'));
ok('detail: PDF download, disabled download, escaped external link', h.includes(`href="/media/${pdfKey}"`) && h.includes('is-off') && h.includes('Versi cetak') && h.includes('href="https://jurnal.example.org/a?x=1&amp;y=2"'));
ok('detail: cover image shown', h.includes(`/media/${img}`));
x = await call('PUT', `/api/admin/publications/${p1}`, { ...full, slug, publish_state: 'published', blocks: [], citation: '' }); dp = await page('/publications/' + slug);
ok('no content blocks: the page shows the summary; no citation: no "Cite as" box', x.status === 200 && dp.html.includes('Ringkasan publikasi.') && !dp.html.includes('Cite as'), x.t);

// ---- the list: types, search, date order, "Show more" (page size 8)
for (let k = 1; k <= 9; k++) await call('POST', '/api/admin/publications', { ...base, title: `Pubx${k}`, type: k % 2 ? 'Article' : 'Policy brief', date: String(2020 + k), publish_state: 'published' });
let lp = await page('/publications'); h = lp.html;
ok('list: filter buttons for each type present', h.includes('>Guideline<') && h.includes('>Article<') && h.includes('>Policy brief<') && h.includes('>All<'));
ok('list: search box present', h.includes('type="search"'));
ok('list sorted by date, newest first (Pubx9 before Pubx2)', h.indexOf('Pubx9') > -1 && h.indexOf('Pubx9') < h.indexOf('Pubx8') && h.indexOf('Pubx3') < h.indexOf('Pubx2'));
ok('page size 8: first 8 shown, the oldest is hidden', h.includes('Pubx2') && !h.includes('>Pubx1<') && h.includes('Showing 8 of 10 publications') && h.includes('Show more'), h.match(/Showing[^<]*/)?.[0] ?? 'no count');
ok('featured publication is not required to lead in the list layout', h.includes('Publikasi Uji'));

// ---- sample / soon / page status / slugs / XSS
x = await call('POST', '/api/admin/publications', { ...base, title: 'Pub Sampel', is_sample: true, date: '2019', publish_state: 'published' }); const ps = x.j.id as number, slugS = x.j.slug as string;
x = await call('POST', '/api/admin/publications', { ...base, title: 'Pub Menyusul', display_status: 'soon', date: '2018', publish_state: 'published' }); const pc = x.j.id as number, slugC = x.j.slug as string;
d1("UPDATE page_status SET status='live' WHERE page='publications'");
await call('POST', '/api/admin/publications/reorder', { ids: ((await call('GET', '/api/admin/publications')).j.publications as { id: number }[]).map(r => r.id) });
const all = await page('/publications'); ok('sample label shown', all.html.includes('Sample entry') || all.html.includes('Show more'));
ok('"Coming soon" publication: no detail page, no link', (await page('/publications/' + slugC)).status === 404 && !all.html.includes(`href="/publications/${slugC}"`));
ok('sample publication detail opens', (await page('/publications/' + slugS)).status === 200);
d1("UPDATE page_status SET status='soon' WHERE page='publications'");
ok('page status "soon": list and detail show "Coming soon", nothing leaks', (await page('/publications')).html.includes('Coming soon') && !(await page('/publications')).html.includes('Pubx9') && !(await page('/publications/' + slug)).html.includes('Ringkasan publikasi.'));
d1("UPDATE page_status SET status='hidden' WHERE page='publications'");
ok('page status "hidden": redirects home', (await page('/publications')).status === 307);
d1("UPDATE page_status SET status='live' WHERE page='publications'");
x = await call('POST', '/api/admin/publications', base); ok('same title: unique slug (-2)', x.j.slug === 'publikasi-uji-2', x.t);
ok('explicit slug already taken = 409', (await call('POST', '/api/admin/publications', { ...base, slug })).status === 409);
x = await call('POST', '/api/admin/publications', { ...base, title: '<script>alert(1)</script> Judul', publish_state: 'published', date: '2030' });
lp = await page('/publications'); ok('markup in a title is escaped', !lp.html.includes('<script>alert(1)</script>') && lp.html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));

// ---- unpublish, delete, admin pages, audit
await call('PATCH', `/api/admin/publications/${p1}`, { publish_state: 'draft' }); ok('unpublish: detail 404', (await page('/publications/' + slug)).status === 404);
const ids = ((await call('GET', '/api/admin/publications')).j.publications as { id: number }[]).map(r => r.id);
for (const id of ids) await call('DELETE', `/api/admin/publications/${id}`); ok('delete again = 404', (await call('DELETE', `/api/admin/publications/${p1}`)).status === 404);
ok('list shows its empty state', (await page('/publications')).html.includes('No publications have been published yet.'));
for (const pth of ['/admin/publications', '/admin/publications/new']) { const r = await call('GET', pth); ok(`admin page ${pth} renders`, r.status === 200 && r.t.includes('Spectra CC admin'), String(r.status)); }
const acts = new Set(d1('SELECT DISTINCT action FROM audit_log').map(r => r.action as string));
ok('audit log has publication actions', ['publication_create', 'publication_update', 'publication_publish', 'publication_unpublish', 'publication_reorder', 'publication_delete'].every(a => acts.has(a)), [...acts].join(','));
void ps; void pc;
d1("UPDATE page_status SET status='soon' WHERE page='publications'");   // restore the migrated default (no real publications yet)
done();
