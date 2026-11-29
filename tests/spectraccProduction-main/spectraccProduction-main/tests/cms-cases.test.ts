import { ok, done, d1, call, page, signIn, upload } from './helpers.ts';
await signIn();

for (const [m, p] of [['GET', '/api/admin/cases'], ['POST', '/api/admin/cases'], ['PUT', '/api/admin/cases/1'], ['PATCH', '/api/admin/cases/1'], ['DELETE', '/api/admin/cases/1'], ['POST', '/api/admin/cases/reorder']] as const) {
  const x = await call(m, p, {}, { auth: false }); ok(`${m} ${p} without session = 401`, x.status === 401, String(x.status));
}
ok('foreign Origin = 403', (await call('POST', '/api/admin/cases', { title: 'x' }, { origin: 'https://evil.example' })).status === 403);

const img = await upload('cases'), PDF = Buffer.from('%PDF-1.4\n%%EOF\n');
const pdf = async () => (await call('POST', '/api/admin/media?scope=cases', undefined, { raw: PDF as unknown as BodyInit, ctype: 'application/pdf' })).j.key as string;
const pdfKey = await pdf();
const base = { title: 'Studi Kasus Uji', pillar: 'Technical support', client: 'Mitra Y', period: '2025', context: 'Mitra menghadapi masalah X.', approach: ['Langkah A', 'Langkah B', 'Langkah C'], outcome: 'Mitra kini punya Y.', tags: ['uji'], publish_state: 'draft' };
const bad = async (n: string, patch: Record<string, unknown>, field: string) => { const r = await call('POST', '/api/admin/cases', { ...base, ...patch }); ok(`reject: ${n}`, r.status === 400 && r.j.field === field, `${r.status} ${r.t}`); };

// ---- the three-part structure is mandatory
await bad('missing title', { title: '' }, 'title'); await bad('missing pillar', { pillar: '' }, 'pillar'); await bad('missing context', { context: '' }, 'context'); await bad('missing outcome', { outcome: '' }, 'outcome');
await bad('no approach steps', { approach: [] }, 'approach'); await bad('approach with only blank steps', { approach: ['', '  '] }, 'approach'); await bad('21 approach steps', { approach: Array(21).fill('x') }, 'approach');
await bad('approach step too long', { approach: ['x'.repeat(501)] }, 'approach'); await bad('approach not a list', { approach: 'Langkah' }, 'approach'); await bad('context too long', { context: 'x'.repeat(3001) }, 'context'); await bad('period too long', { period: 'x'.repeat(61) }, 'period');
// ---- compare slider settings
await bad('three period labels', { feature: { kind: 'compare', seed: 3, labels: ['2010', '2015', '2020'] } }, 'feature'); await bad('period label too long', { feature: { kind: 'compare', seed: 3, labels: ['2015', 'x'.repeat(13)] } }, 'feature');
await bad('one period label', { feature: { kind: 'compare', seed: 3, labels: ['2015'] } }, 'feature'); await bad('unknown figure type', { feature: { kind: 'bomb' } }, 'feature'); await bad('seed out of range', { feature: { kind: 'compare', seed: 100 } }, 'feature');
// ---- shared rules still apply here
await bad('javascript: link', { links: [{ label: 'x', url: 'javascript:alert(1)' }] }, 'url'); await bad('an image used as a download', { files: [{ label: 'x', key: img }] }, 'files'); await bad('a PDF used as an image block', { blocks: [{ type: 'image', key: pdfKey }] }, 'blocks');
await bad('image never uploaded', { image_key: 'img/cases/AAAAAAAAAAAAAAAA.png' }, 'image_key'); await bad('bad display status', { display_status: 'hidden' }, 'display_status'); await bad('invalid slug', { slug: 'Bad Slug' }, 'slug');

// ---- create, privacy, round trip (compare labels survive)
const full = { ...base, feature: { kind: 'compare', seed: 5, labels: ['2015', '2025'] }, feature_visible: true, caption: 'Perbandingan', files: [{ label: 'Ringkasan', key: pdfKey, format: 'PDF', size: '0.0 MB' }], links: [{ label: 'Laporan', url: 'https://laporan.example.org/?a=1&b=2' }],
  blocks: [{ type: 'heading', level: 2, text: 'Catatan tambahan' }, { type: 'paragraph', text: 'Teks <i>tambahan</i>.' }] };
let x = await call('POST', '/api/admin/cases', full); const c1 = x.j.id as number, slug = x.j.slug as string;
ok('create draft = 201 (slug from title)', x.status === 201 && slug === 'studi-kasus-uji', x.t);
ok('draft: detail page 404 and absent from the list', (await page('/case-studies/' + slug)).status === 404 && !(await page('/case-studies')).html.includes('Studi Kasus Uji'));
x = await call('GET', `/api/admin/cases/${c1}`); const f = JSON.parse(x.j.feature as string);
ok('stored figure keeps kind, seed and both period labels; steps keep their order', f.kind === 'compare' && f.seed === 5 && f.labels.join() === '2015,2025' && JSON.parse(x.j.approach as string).join() === 'Langkah A,Langkah B,Langkah C');

// ---- publish: the list shows the story in full and links to the page
await call('PATCH', `/api/admin/cases/${c1}`, { publish_state: 'published' });
const lp = await page('/case-studies'), lh = lp.html;
ok('list (story layout): context, all steps and outcome are shown inline', lh.includes('Mitra menghadapi masalah X.') && lh.includes('Langkah A') && lh.includes('Langkah C') && lh.includes('Mitra kini punya Y.'));
ok('list: each case links to its own page ("Open case study")', lh.includes(`href="/case-studies/${slug}"`) && lh.includes('Open case study'));
ok('list: the before/after figure container is present', lh.includes('fig-host'));
const dp = await page('/case-studies/' + slug), h = dp.html;
ok('detail 200: title, partner, period', dp.status === 200 && h.includes('<h1>Studi Kasus Uji</h1>') && h.includes('Mitra Y') && h.includes('2025'));
ok('detail: Context, Approach (steps in order) and Outcome', h.includes('>Context<') && h.includes('>Approach<') && h.includes('>Outcome<') && h.indexOf('Langkah A') < h.indexOf('Langkah B') && h.indexOf('Langkah B') < h.indexOf('Langkah C') && h.indexOf('>Context<') < h.indexOf('>Approach<') && h.indexOf('>Approach<') < h.indexOf('>Outcome<'));
ok('detail: extra blocks come after the story, HTML in text is escaped', h.indexOf('>Outcome<') < h.indexOf('Catatan tambahan') && h.includes('Teks &lt;i&gt;tambahan&lt;/i&gt;.') && !h.includes('<i>tambahan</i>'));
ok('detail: comparison figure present; PDF and external link rendered safely', h.includes('fig-host') && h.includes(`/media/${pdfKey}`) && h.includes('href="https://laporan.example.org/?a=1&amp;b=2"') && /rel="noopener noreferrer"/.test(h));
x = await call('PUT', `/api/admin/cases/${c1}`, { ...full, slug, publish_state: 'published', image_key: img }); let d2 = await page('/case-studies/' + slug);
ok('a real image replaces the generated figure', x.status === 200 && d2.html.includes(`/media/${img}`) && !d2.html.includes('fig-host'), x.t);
x = await call('PUT', `/api/admin/cases/${c1}`, { ...full, slug, publish_state: 'published', feature_visible: false }); d2 = await page('/case-studies/' + slug);
ok('figure switched off: nothing drawn', x.status === 200 && !d2.html.includes('fig-host'));

// ---- sample, coming soon, slugs, XSS
x = await call('POST', '/api/admin/cases', { ...base, title: 'Kasus Sampel', is_sample: true, publish_state: 'published' }); const c2 = x.j.id as number, slug2 = x.j.slug as string;
x = await call('POST', '/api/admin/cases', { ...base, title: 'Kasus Menyusul', display_status: 'soon', publish_state: 'published' }); const c3 = x.j.id as number, slug3 = x.j.slug as string;
let l2 = await page('/case-studies'); ok('sample entry is labelled', l2.html.includes('Sample entry'));
ok('"Coming soon" case: badge shown, no link, no detail page', l2.html.includes('Kasus Menyusul') && l2.html.includes('Coming soon') && !l2.html.includes(`href="/case-studies/${slug3}"`) && (await page('/case-studies/' + slug3)).status === 404);
ok('sample case detail page opens', (await page('/case-studies/' + slug2)).status === 200);
x = await call('POST', '/api/admin/cases', base); ok('same title: unique slug (-2)', x.j.slug === 'studi-kasus-uji-2', x.t); const c4 = x.j.id as number;
ok('explicit slug already taken = 409', (await call('POST', '/api/admin/cases', { ...base, slug })).status === 409);
x = await call('POST', '/api/admin/cases', { ...base, title: '<script>alert(1)</script> Judul', context: '<img src=x onerror=alert(2)>', publish_state: 'published' }); const c5 = x.j.id as number;
l2 = await page('/case-studies'); ok('markup in title and context is escaped', !l2.html.includes('<script>alert(1)</script>') && !l2.html.includes('<img src=x onerror') && l2.html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));

// ---- reorder, unpublish, delete
const ids = ((await call('GET', '/api/admin/cases')).j.cases as { id: number }[]).map(r => r.id), rev = [...ids].reverse();
ok('reorder persists; stale list = 400', (await call('POST', '/api/admin/cases/reorder', { ids: rev })).status === 200 && JSON.stringify(((await call('GET', '/api/admin/cases')).j.cases as { id: number }[]).map(r => r.id)) === JSON.stringify(rev) && (await call('POST', '/api/admin/cases/reorder', { ids: ids.slice(1) })).status === 400);
await call('PATCH', `/api/admin/cases/${c1}`, { publish_state: 'draft' }); ok('unpublish: detail = 404', (await page('/case-studies/' + slug)).status === 404);
for (const id of ids) await call('DELETE', `/api/admin/cases/${id}`); ok('delete again = 404', (await call('DELETE', `/api/admin/cases/${c1}`)).status === 404);
ok('list shows its empty state', (await page('/case-studies')).html.includes('No case studies have been published yet.'));
for (const pth of ['/admin/cases', '/admin/cases/new']) { const r = await call('GET', pth); ok(`admin page ${pth} renders`, r.status === 200 && r.t.includes('Spectra CC admin'), String(r.status)); }
const acts = new Set(d1('SELECT DISTINCT action FROM audit_log').map(r => r.action as string));
ok('audit log has case actions', ['case_create', 'case_update', 'case_publish', 'case_unpublish', 'case_reorder', 'case_delete'].every(a => acts.has(a)), [...acts].join(','));
void c2; void c3; void c4; void c5;
done();
