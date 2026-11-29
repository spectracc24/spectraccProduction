import { ok, done, d1, call, page, signIn } from './helpers.ts';
await signIn();

// ---- snapshot so the suite leaves the migrated settings exactly as it found them
const snap = { settings: d1('SELECT key,value FROM site_settings'), links: d1('SELECT platform,label,handle,url,description,cta,featured FROM social_links ORDER BY sort_order'), pages: d1('SELECT page,status FROM page_status'), display: d1('SELECT module,config FROM display_settings') };

for (const [m, p] of [['GET', '/api/admin/settings'], ['PUT', '/api/admin/settings/site'], ['PUT', '/api/admin/settings/social'], ['PUT', '/api/admin/settings/pages'], ['PUT', '/api/admin/settings/display']] as const) {
  const x = await call(m, p, {}, { auth: false }); ok(`${m} ${p} without session = 401`, x.status === 401, String(x.status));
}
ok('foreign Origin = 403', (await call('PUT', '/api/admin/settings/site', {}, { origin: 'https://evil.example' })).status === 403);
ok('admin Settings page renders', (await call('GET', '/admin/settings')).t.includes('Contact and site'));

// ================= contact + site =================
const site = { email: 'halo@example.org', phone: '+62 561 123 456', address: 'Jl. Uji No. 1, Pontianak', website: 'https://uji.example.org', region: 'Pontianak Uji, Indonesia', meta_title: 'Judul Situs Uji', meta_description: 'Deskripsi situs uji.' };
const badSite = async (n: string, patch: Record<string, unknown>, field: string) => { const r = await call('PUT', '/api/admin/settings/site', { ...site, ...patch }); ok(`reject site: ${n}`, r.status === 400 && r.j.field === field, `${r.status} ${r.t}`); };
await badSite('invalid email', { email: 'nope' }, 'email'); await badSite('phone with letters', { phone: 'call me' }, 'phone'); await badSite('javascript: website', { website: 'javascript:alert(1)' }, 'website');
await badSite('address too long', { address: 'x'.repeat(301) }, 'address'); await badSite('region too long', { region: 'x'.repeat(121) }, 'region'); await badSite('site title too long', { meta_title: 'x'.repeat(71) }, 'meta_title'); await badSite('description too long', { meta_description: 'x'.repeat(301) }, 'meta_description');
let x = await call('PUT', '/api/admin/settings/site', site); ok('save contact + site = 200', x.status === 200, x.t);
let c = await page('/contact'); let h = c.html;
ok('Contact page shows email, phone, address, website and region from settings', h.includes('halo@example.org') && h.includes('+62 561 123 456') && h.includes('Jl. Uji No. 1, Pontianak') && h.includes('https://uji.example.org') && h.includes('Pontianak Uji, Indonesia'));
ok('mailto link uses the saved email', h.includes('mailto:halo@example.org'));
let home = await page('/');
ok('home page: <title> and meta description come from settings', home.html.includes('<title>Judul Situs Uji</title>') && home.html.includes('content="Deskripsi situs uji."'));
ok('footer shows the saved region', home.html.includes('Pontianak Uji, Indonesia'));
x = await call('PUT', '/api/admin/settings/site', { ...site, address: '<script>alert(1)</script>', meta_description: '"><script>alert(2)</script>' }); c = await page('/contact'); home = await page('/');
ok('markup in address and description is escaped (page body and <head>)', !c.html.includes('<script>alert(1)</script>') && !home.html.includes('<script>alert(2)</script>') && c.html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
x = await call('PUT', '/api/admin/settings/site', { ...site, email: '', address: '', meta_title: '', meta_description: '' }); c = await page('/contact'); home = await page('/');
ok('empty email: "being set up" message instead of a mail box', c.html.includes('being set up') && !c.html.includes('Write an email'));
ok('empty address: the Address row disappears', !c.html.includes('Address</small>'));
ok('empty site title/description: defaults are used', home.html.includes('<title>Spectra Citra Cendekia</title>') && home.html.includes('helps growing environmental initiatives'));
ok('other pages keep their own titles', (await page('/about')).html.includes('<title>About Us | Spectra CC</title>'));

// ================= social links =================
const link = (o: Record<string, unknown>) => ({ platform: 'linkedin', label: 'LinkedIn', handle: '@uji', url: 'https://linkedin.com/company/uji', description: 'Profil', cta: 'Buka', featured: false, ...o });
const before = (d1('SELECT COUNT(*) AS n FROM social_links')[0].n as number);
const badSoc = async (n: string, links: unknown) => { const r = await call('PUT', '/api/admin/settings/social', { links }); ok(`reject social: ${n}`, r.status === 400, `${r.status} ${r.t}`); };
await badSoc('unknown platform', [link({ platform: 'myspace' })]); await badSoc('missing label', [link({ label: '' })]); await badSoc('javascript: address', [link({ url: 'javascript:alert(1)' })]); await badSoc('handle too long', [link({ handle: 'x'.repeat(81) })]);
await badSoc('21 links', Array(21).fill(link({}))); await badSoc('not a list', 'x'); await badSoc('one bad item among good ones', [link({}), link({ label: 'Dua' }), link({ url: 'ftp://x.org' })]);
ok('a rejected save changes nothing (atomic)', d1('SELECT COUNT(*) AS n FROM social_links')[0].n === before);
x = await call('PUT', '/api/admin/settings/social', { links: [link({ label: 'Satu', platform: 'github', url: 'https://github.com/uji', featured: true }), link({ label: 'Dua tanpa alamat', platform: 'youtube', url: '' }), link({ label: 'Tiga', platform: 'other', url: 'https://situs.example.org' })] });
ok('save 3 social links = 200', x.status === 200, x.t);
c = await page('/contact'); home = await page('/');
ok('Find us shows only links that have an address, in order', c.html.includes('Satu') && c.html.includes('Tiga') && !c.html.includes('Dua tanpa alamat') && c.html.indexOf('Satu') < c.html.indexOf('Tiga') && c.html.includes('id="find-us"'));
ok('featured link is highlighted; external links are safe', c.html.includes('find-card featured') && /href="https:\/\/github\.com\/uji"[^>]*rel="noopener noreferrer"/.test(c.html));
ok('footer social icons follow the same list', home.html.includes('href="https://github.com/uji"') && !home.html.includes('Dua tanpa alamat'));
ok('the link without an address is kept in the database', d1("SELECT COUNT(*) AS n FROM social_links WHERE label='Dua tanpa alamat'")[0].n === 1);
x = await call('PUT', '/api/admin/settings/social', { links: [] }); c = await page('/contact'); home = await page('/');
ok('empty list: Find us section and footer icons disappear', x.status === 200 && !c.html.includes('id="find-us"') && !home.html.includes('class="soc-row"'));

// ================= page visibility =================
const badPg = async (n: string, body: unknown) => { const r = await call('PUT', '/api/admin/settings/pages', body); ok(`reject pages: ${n}`, r.status === 400, `${r.status} ${r.t}`); };
await badPg('the map is not manageable', { status: { map: 'live' } }); await badPg('unknown page', { status: { foo: 'live' } }); await badPg('bad status', { status: { projects: 'draft' } }); await badPg('empty', { status: {} }); await badPg('not an object', { status: 'live' }); await badPg('one bad entry rejects all', { status: { projects: 'hidden', courses: 'nope' } });
ok('a rejected change left projects as it was', d1("SELECT status FROM page_status WHERE page='projects'")[0].status === 'live');
x = await call('PUT', '/api/admin/settings/pages', { status: { projects: 'hidden', courses: 'soon' } }); ok('save page visibility = 200', x.status === 200, x.t);
home = await page('/'); const nav = home.html;
ok('hidden page: removed from header and footer', !nav.includes('href="/projects"'));
ok('soon page: stays in the menu with a "Soon" badge', nav.includes('href="/courses"') && /href="\/courses"[^>]*>Course<span class="soon-b sm">Soon/.test(nav));
ok('hidden page: visiting it redirects home', (await page('/projects')).status === 307);
ok('soon page: shows "Coming soon"', (await page('/courses')).html.includes('Coming soon'));
await call('PUT', '/api/admin/settings/pages', { status: { projects: 'live', courses: 'live' } }); ok('back to live: link and page return', (await page('/')).html.includes('href="/projects"') && (await page('/projects')).status === 200);

// ================= list display =================
const badDisp = async (n: string, module: string, config: unknown) => { const r = await call('PUT', '/api/admin/settings/display', { module, config }); ok(`reject display: ${n}`, r.status === 400, `${r.status} ${r.t}`); };
await badDisp('unknown module', 'map', { columns: 2 }); await badDisp('technical option is not exposed (mediaRatio)', 'projects', { mediaRatio: '1/1' }); await badDisp('unknown key', 'projects', { evil: true }); await badDisp('invalid layout', 'projects', { layout: 'masonry' });
await badDisp('columns 0', 'projects', { columns: 0 }); await badDisp('columns 5', 'projects', { columns: 5 }); await badDisp('page size 51', 'publications', { pageSize: 51 }); await badDisp('invalid sort', 'cases', { sort: 'random' }); await badDisp('note too long', 'projects', { sampleNote: 'x'.repeat(301) });
await badDisp('empty change', 'projects', {}); await badDisp('filters as text', 'projects', { filters: 'yes' }); await badDisp('team columns 7', 'team', { columns: 7 }); await badDisp('team unknown key', 'team', { layout: 'grid' }); await badDisp('config not an object', 'projects', 'x');
const cfgBefore = JSON.parse(d1("SELECT config FROM display_settings WHERE module='projects'")[0].config as string);
x = await call('PUT', '/api/admin/settings/display', { module: 'projects', config: { columns: 2, sampleNote: 'Catatan daftar uji' } }); ok('save projects display = 200', x.status === 200, x.t);
const cfgAfter = JSON.parse(d1("SELECT config FROM display_settings WHERE module='projects'")[0].config as string);
ok('saving merges: the options not shown in the admin (image ratio, shown fields) are preserved', cfgAfter.columns === 2 && cfgAfter.mediaRatio === cfgBefore.mediaRatio && JSON.stringify(cfgAfter.show) === JSON.stringify(cfgBefore.show) && cfgAfter.layout === cfgBefore.layout);
const pj = await call('POST', '/api/admin/projects', { title: 'Proyek Tampilan', pillar: 'Applied studies', publish_state: 'published' });
let lp = await page('/projects'); ok('projects list: 2 columns and the note above the list', lp.html.includes('--cols:2') && lp.html.includes('Catatan daftar uji'));
await call('PUT', '/api/admin/settings/display', { module: 'cases', config: { layout: 'grid', columns: 3 } });
const cs = await call('POST', '/api/admin/cases', { title: 'Kasus Tampilan', pillar: 'Applied studies', context: 'c', approach: ['a'], outcome: 'o', publish_state: 'published' });
lp = await page('/case-studies'); ok('case studies list switches layout from story to grid', lp.html.includes('col-grid') && !lp.html.includes('col-story'));
await call('PUT', '/api/admin/settings/display', { module: 'projects', config: { filters: false, search: false } }); lp = await page('/projects');
ok('filters and search can be switched off', !lp.html.includes('type="search"'));
await call('PUT', '/api/admin/settings/display', { module: 'projects', config: { filters: true, search: true } });
// team
const dsc = await call('POST', '/api/admin/disciplines', { name: 'Disiplin Tampilan' }); const ex = await call('POST', '/api/admin/team', { grp: 'expert', name: 'Ahli Tampilan', publish_state: 'published', discipline_ids: [dsc.j.id] });
let ab = await page('/about'); ok('team (defaults): network and filter buttons present', ab.html.includes('class="net"') && ab.html.includes('All disciplines'));
await call('PUT', '/api/admin/settings/display', { module: 'team', config: { showFilters: false, columns: 3 } }); ab = await page('/about');
ok('team: filter buttons off, network still on, 3 cards per row', ab.html.includes('class="net"') && !ab.html.includes('All disciplines') && ab.html.includes('--cols:3'));
await call('PUT', '/api/admin/settings/display', { module: 'team', config: { showNetwork: false } }); ab = await page('/about');
ok('team: network diagram can be switched off', !ab.html.includes('class="net"') && ab.html.includes('Ahli Tampilan'));
await call('DELETE', `/api/admin/team/${ex.j.id}`); await call('DELETE', `/api/admin/disciplines/${dsc.j.id}`); await call('DELETE', `/api/admin/projects/${pj.j.id}`); await call('DELETE', `/api/admin/cases/${cs.j.id}`);

// ================= audit + full restore =================
const acts = new Set(d1('SELECT DISTINCT action FROM audit_log').map(r => r.action as string));
ok('audit log has the settings actions', ['settings_site', 'settings_social', 'settings_pages', 'settings_display'].every(a => acts.has(a)), [...acts].join(','));
for (const r of snap.display) d1(`UPDATE display_settings SET config='${String(r.config).replace(/'/g, "''")}' WHERE module='${r.module}'`);
for (const r of snap.pages) d1(`UPDATE page_status SET status='${r.status}' WHERE page='${r.page}'`);
d1("DELETE FROM site_settings"); for (const r of snap.settings) d1(`INSERT INTO site_settings (key,value) VALUES ('${r.key}','${String(r.value).replace(/'/g, "''")}')`);
x = await call('PUT', '/api/admin/settings/social', { links: snap.links.map(l => ({ ...l, featured: !!l.featured })) });
ok('original settings restored through the admin API and verified', x.status === 200 && d1('SELECT COUNT(*) AS n FROM social_links')[0].n === snap.links.length && d1("SELECT status FROM page_status WHERE page='publications'")[0].status === snap.pages.find(p => p.page === 'publications')!.status);
done();
