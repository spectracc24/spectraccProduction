import { ok, done, d1, call, page, signIn, upload, PNG, BASE } from './helpers.ts';
await signIn();

for (const [m, p] of [['GET', '/api/admin/projects'], ['POST', '/api/admin/projects'], ['PUT', '/api/admin/projects/1'], ['PATCH', '/api/admin/projects/1'], ['DELETE', '/api/admin/projects/1'], ['POST', '/api/admin/projects/reorder']] as const) {
  const x = await call(m, p, {}, { auth: false }); ok(`${m} ${p} without session = 401`, x.status === 401, String(x.status));
}
ok('foreign Origin = 403', (await call('POST', '/api/admin/projects', { title: 'x' }, { origin: 'https://evil.example' })).status === 403);

const PDF = Buffer.from('%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n');
const pdf = async () => (await call('POST', '/api/admin/media?scope=projects', undefined, { raw: PDF as unknown as BodyInit, ctype: 'application/pdf' })).j.key as string;
const img = await upload('projects'), img2 = await upload('projects'), pdfKey = await pdf();
ok('PDF upload returns a files/projects key', /^files\/projects\/[A-Za-z0-9_-]{16,}\.pdf$/.test(pdfKey), pdfKey);

const base = { title: 'Proyek Uji Satu', pillar: 'Applied studies', area: 'Forest monitoring', client: 'Mitra X', location: 'Kalimantan', year: '2026', summary: 'Ringkasan proyek.', deliverables: ['Peta', 'Laporan'], tags: ['hutan'], publish_state: 'draft' };
const bad = async (n: string, patch: Record<string, unknown>, field: string, status = 400) => { const r = await call('POST', '/api/admin/projects', { ...base, ...patch }); ok(`reject: ${n}`, r.status === status && r.j.field === field, `${r.status} ${r.t}`); };

// ---- field validation
await bad('missing title', { title: '' }, 'title'); await bad('missing pillar', { pillar: '' }, 'pillar');
await bad('figure type compare is for case studies only', { feature: { kind: 'compare', seed: 3 } }, 'feature'); await bad('unknown figure type', { feature: { kind: 'bomb', seed: 3 } }, 'feature');
await bad('figure seed 0', { feature: { kind: 'lc', seed: 0 } }, 'feature'); await bad('figure seed 100', { feature: { kind: 'lc', seed: 100 } }, 'feature'); await bad('figure seed 1.5', { feature: { kind: 'lc', seed: 1.5 } }, 'feature');
await bad('javascript: link', { links: [{ label: 'x', url: 'javascript:alert(1)' }] }, 'url'); await bad('link without address', { links: [{ label: 'x' }] }, 'links');
await bad('javascript: file link', { files: [{ label: 'x', url: 'javascript:alert(1)' }] }, 'url'); await bad('file key with a bad pattern', { files: [{ label: 'x', key: 'files/projects/../../x.pdf' }] }, 'files');
await bad('file key never uploaded', { files: [{ label: 'x', key: 'files/projects/AAAAAAAAAAAAAAAA.pdf' }] }, 'files'); await bad('an image key used as a download', { files: [{ label: 'x', key: img }] }, 'files');
await bad('file without label', { files: [{ url: 'https://x.org/a.pdf' }] }, 'label'); await bad('bad display status', { display_status: 'hidden' }, 'display_status'); await bad('non-boolean sample flag', { is_sample: 'yes' }, 'is_sample'); await bad('invalid slug', { slug: 'Bad Slug' }, 'slug');
await bad('cover image never uploaded', { image_key: 'img/projects/AAAAAAAAAAAAAAAA.png' }, 'image_key'); await bad('a PDF used as cover image', { image_key: pdfKey }, 'image_key');

// ---- block validation
const blk = async (n: string, blocks: unknown) => { const r = await call('POST', '/api/admin/projects', { ...base, blocks }); ok(`reject block: ${n}`, r.status === 400 && r.j.field === 'blocks', `${r.status} ${r.t}`); };
await blk('unknown type', [{ type: 'script', text: 'x' }]); await blk('heading level 4', [{ type: 'heading', level: 4, text: 'x' }]); await blk('empty paragraph', [{ type: 'paragraph', text: '  ' }]); await blk('paragraph not text', [{ type: 'paragraph', text: 5 }]);
await blk('list without items', [{ type: 'list', items: [] }]); await blk('list items not a list', [{ type: 'list', items: 'a' }]); await blk('image never uploaded', [{ type: 'image', key: 'img/projects/AAAAAAAAAAAAAAAA.png' }]);
await blk('PDF as image', [{ type: 'image', key: pdfKey }]); await blk('gallery with 13 images', [{ type: 'gallery', images: Array(13).fill({ key: img }) }]); await blk('empty gallery', [{ type: 'gallery', images: [] }]);
await blk('table row not a list', [{ type: 'table', rows: ['a'] }]); await blk('table with no rows', [{ type: 'table', rows: [] }]); await blk('empty references', [{ type: 'references', items: [] }]);
await blk('101 blocks', Array(101).fill({ type: 'paragraph', text: 'x' })); await blk('content over 200 KB', Array(41).fill({ type: 'paragraph', text: 'x'.repeat(5000) })); await blk('block is not an object', ['text']); await blk('blocks is not a list', 'text');

// ---- create a full project (draft) and check privacy
const full = {
  ...base, feature: { kind: 'carbon', seed: 4 }, feature_visible: true, caption: 'Keterangan',
  files: [{ label: 'Laporan akhir', key: pdfKey, format: 'PDF', size: '0.0 MB' }, { label: 'Data', url: 'https://data.example.org/x.zip', format: 'ZIP' }, { label: 'Menyusul' }],
  links: [{ label: 'Situs proyek', url: 'https://proyek.example.org/?a=1&b=2' }],
  blocks: [{ type: 'heading', level: 2, text: 'Latar belakang' }, { type: 'paragraph', text: 'Isi <b>tidak</b> jadi HTML & aman.' }, { type: 'heading', level: 3, text: 'Sub' }, { type: 'list', ordered: true, items: ['satu', 'dua'] },
    { type: 'quote', text: 'Kutipan uji', cite: 'Sumber X' }, { type: 'image', key: img, alt: 'Alt uji', caption: 'Gambar satu' }, { type: 'gallery', images: [{ key: img, caption: 'G1' }, { key: img2, caption: 'G2' }] },
    { type: 'table', head: ['Kolom A', 'Kolom B'], rows: [['a1', 'b1'], ['a2', 'b2']] }, { type: 'references', items: ['Ref satu', 'Ref dua'] }]
};
let x = await call('POST', '/api/admin/projects', full); const p1 = x.j.id as number, slug = x.j.slug as string;
ok('create full draft project = 201 (slug from title)', x.status === 201 && slug === 'proyek-uji-satu', x.t);
ok('draft detail page = 404, absent from the list', (await page('/projects/' + slug)).status === 404 && !(await page('/projects')).html.includes('Proyek Uji Satu'));
x = await call('GET', `/api/admin/projects/${p1}`); ok('stored JSON round-trips (blocks, files, links, feature)', x.status === 200 && JSON.parse(x.j.blocks as string).length === 9 && JSON.parse(x.j.files as string).length === 3 && JSON.parse(x.j.feature as string).kind === 'carbon');

// ---- publish and read the public pages
await call('PATCH', `/api/admin/projects/${p1}`, { publish_state: 'published' });
let lp = await page('/projects'); ok('list: title and pillar filter button', lp.html.includes('Proyek Uji Satu') && lp.html.includes('Applied studies'));
let dp = await page('/projects/' + slug), h = dp.html;
ok('detail 200 with title, summary, partner, location, year', dp.status === 200 && h.includes('<h1>Proyek Uji Satu</h1>') && h.includes('Ringkasan proyek.') && h.includes('Mitra X') && h.includes('Kalimantan') && h.includes('2026'));
ok('blocks: heading 2 and 3, ordered list, quote with source', h.includes('<h2 class="dt-h2">Latar belakang</h2>') && h.includes('>Sub</h3>') && h.includes('<ol class="dt-list">') && h.includes('Kutipan uji') && h.includes('Sumber X'));
ok('blocks: paragraph is escaped (no HTML injection)', h.includes('Isi &lt;b&gt;tidak&lt;/b&gt; jadi HTML &amp; aman.') && !h.includes('Isi <b>tidak</b>'));
ok('blocks: image with alt + caption, 2-image gallery', h.includes(`src="/media/${img}"`) && h.includes('alt="Alt uji"') && h.includes('Gambar satu') && h.includes('G1') && h.includes('G2'));
ok('blocks: table with headings, references', h.includes('<th>Kolom A</th>') && h.includes('<td>b2</td>') && h.includes('>Ref satu<') && h.includes('References'));
ok('PDF download: served from /media, has the download attribute', new RegExp(`href="/media/${pdfKey.replace(/\//g, '\\/')}"[^>]*download`).test(h) && h.includes('Laporan akhir'));
ok('external download opens safely in a new tab', /href="https:\/\/data\.example\.org\/x\.zip"[^>]*target="_blank"[^>]*rel="noopener noreferrer"/.test(h));
ok('download without a file shows a disabled "Coming soon" button', h.includes('is-off') && h.includes('Menyusul'));
ok('external link rendered escaped with rel=noopener', h.includes('href="https://proyek.example.org/?a=1&amp;b=2"') && h.includes('Situs proyek'));
ok('generated figure shows (visible, no image yet)', h.includes('fig-host'));
const pdfRes = await fetch(BASE + '/media/' + pdfKey); ok('PDF is served with application/pdf and identical bytes', pdfRes.status === 200 && pdfRes.headers.get('content-type') === 'application/pdf' && Buffer.from(await pdfRes.arrayBuffer()).equals(PDF));
x = await call('PUT', `/api/admin/projects/${p1}`, { ...full, slug, publish_state: 'published', image_key: img }); dp = await page('/projects/' + slug);
ok('a real cover image replaces the figure on the page', x.status === 200 && dp.html.includes(`/media/${img}`) && !dp.html.includes('fig-host'), x.t);
x = await call('PUT', `/api/admin/projects/${p1}`, { ...full, slug, publish_state: 'published', feature_visible: false }); dp = await page('/projects/' + slug);
ok('figure switched off: nothing drawn', x.status === 200 && !dp.html.includes('fig-host'));

// ---- sample + coming soon
x = await call('POST', '/api/admin/projects', { ...base, title: 'Proyek Sampel', is_sample: true, publish_state: 'published' }); const p2 = x.j.id as number, slug2 = x.j.slug as string;
lp = await page('/projects'); ok('sample entry carries the "Sample entry" label', lp.html.includes('Sample entry'));
x = await call('POST', '/api/admin/projects', { ...base, title: 'Proyek Menyusul', display_status: 'soon', publish_state: 'published' }); const p3 = x.j.id as number, slug3 = x.j.slug as string;
lp = await page('/projects'); ok('"Coming soon" item is listed with its badge but is not clickable', lp.html.includes('Proyek Menyusul') && lp.html.includes('Coming soon') && !lp.html.includes(`href="/projects/${slug3}"`));
ok('"Coming soon" item has no detail page (404), nor does a draft', (await page('/projects/' + slug3)).status === 404);
ok('sample entry detail page still opens', (await page('/projects/' + slug2)).status === 200);

// ---- slug, XSS, reorder, delete
x = await call('POST', '/api/admin/projects', base); ok('same title: unique slug (-2)', x.j.slug === 'proyek-uji-satu-2', x.t); const p4 = x.j.id as number;
ok('explicit slug already taken = 409', (await call('POST', '/api/admin/projects', { ...base, slug: slug })).status === 409);
x = await call('POST', '/api/admin/projects', { ...base, title: '<script>alert(1)</script> Judul', publish_state: 'published' }); const p5 = x.j.id as number;
lp = await page('/projects'); ok('markup in a title is escaped in the list', !lp.html.includes('<script>alert(1)</script> Judul') && lp.html.includes('&lt;script&gt;alert(1)&lt;/script&gt; Judul'));
const ids = ((await call('GET', '/api/admin/projects')).j.projects as { id: number }[]).map(r => r.id), rev = [...ids].reverse();
ok('reorder = 200 and persisted', (await call('POST', '/api/admin/projects/reorder', { ids: rev })).status === 200 && JSON.stringify(((await call('GET', '/api/admin/projects')).j.projects as { id: number }[]).map(r => r.id)) === JSON.stringify(rev));
ok('stale reorder list = 400', (await call('POST', '/api/admin/projects/reorder', { ids: ids.slice(1) })).status === 400);
await call('PATCH', `/api/admin/projects/${p1}`, { publish_state: 'draft' }); ok('unpublish: detail = 404', (await page('/projects/' + slug)).status === 404);
for (const id of ids) await call('DELETE', `/api/admin/projects/${id}`); ok('delete again = 404', (await call('DELETE', `/api/admin/projects/${p1}`)).status === 404);
ok('list shows its empty state', (await page('/projects')).html.includes('No projects have been published yet.'));
for (const pth of ['/admin/projects', '/admin/projects/new']) { const r = await call('GET', pth); ok(`admin page ${pth} renders`, r.status === 200 && r.t.includes('Spectra CC admin'), String(r.status)); }
const acts = new Set(d1('SELECT DISTINCT action FROM audit_log').map(r => r.action as string));
ok('audit log has project actions', ['project_create', 'project_update', 'project_publish', 'project_unpublish', 'project_reorder', 'project_delete', 'media_upload'].every(a => acts.has(a)), [...acts].join(','));
void PNG; void p2; void p3; void p4; void p5;
done();
