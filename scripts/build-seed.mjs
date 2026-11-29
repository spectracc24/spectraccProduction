// Usage: node scripts/build-seed.mjs [path-to-old-site-root]
// Reads the ORIGINAL data files (legacy-src/*.js) and produces:
//   seed/seed.sql             INSERTs for migrations/0001_init.sql
//   seed/migration-report.md  what was migrated, how it was classified, and every data issue found
// Nothing is invented: every value comes from the old files. The map module is intentionally skipped.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = process.argv[2] || '/home/claude/spectracc-main';
const SRC = path.resolve('legacy-src');
const OUT = path.resolve('seed');

function load(name) {
  const win = {};
  vm.runInNewContext(fs.readFileSync(path.join(SRC, name + '.js'), 'utf8'), { window: win });
  return win;
}
const { SCC_SITE: SITE } = load('site');
const { SCC_SETTINGS: SETTINGS } = load('settings');
const { SCC_TEAM: TEAM } = load('team');
const { SCC_PROJECTS: PROJECTS } = load('projects');
const { SCC_CASES: CASES } = load('case-studies');
const { SCC_PUBLICATIONS: PUBS } = load('publications');
const { SCC_COURSES: COURSES } = load('courses');

// ---------- helpers ----------
const q = v => (v === undefined || v === null || v === '' ? 'NULL' : "'" + String(v).replace(/'/g, "''") + "'");
const n = v => (Number.isFinite(+v) ? +v : 0);
const j = v => "'" + JSON.stringify(v ?? []).replace(/'/g, "''") + "'";
const slugify = s => String(s).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'item';
const used = new Set();
const uniq = base => { let s = base, i = 2; while (used.has(s)) s = base + '-' + i++; used.add(s); return s; };
const sql = [], issues = [], rows = [];
const note = (mod, id, msg) => issues.push({ mod, id, msg });
const row = (mod, id, title, cls, state, extra = '') => rows.push({ mod, id, title, cls, state, extra });

function mediaKey(p, mod, id, kind) {            // local assets are not bundled into this URL-media deployment
  if (!p) return null;
  if (/^https?:\/\//i.test(p)) return p;
  note(mod, id, `Local media asset is not imported; add a public URL in Admin: ${p}`);
  return null;
}
function fileList(list, mod, id) {                // public URLs retained; local files need external hosting
  return (list || []).map(f => {
    const o = { label: f.label, format: f.format || null, size: f.size || null };
    if (!f.url) { note(mod, id, `File "${f.label}" has an empty URL (kept as a disabled "Coming soon" download).`); return o; }
    if (/^assets\//.test(f.url)) { note(mod, id, `Local PDF is not imported; add a public URL in Admin: ${f.url}`); } else o.url = f.url;
    return o;
  });
}
function linkList(one, many, mod, id) {           // old `link` (single) and `links` (list) are merged into one list
  const all = [...(one ? [one] : []), ...(many || [])];
  return all.filter(l => {
    if (!l.url) { note(mod, id, `Link "${l.label}" has an empty URL (dropped; placeholder).`); return false; }
    return true;
  }).map(l => ({ label: l.label, url: l.url }));
}
// Owner decision: real content is NOT migrated (it will be re-entered in the admin). Set KEEP_REAL=1 to import it anyway.
const SKIP_REAL = process.env.KEEP_REAL !== '1';
const skipped = (mod, id, title) => { row(mod, id, title, 'real', 'skipped (owner will re-enter)'); return true; };
const emptyBracket = s => typeof s === 'string' && /^\[.*\]$/.test(s.trim());

// ---------- site ----------
sql.push('-- site');
for (const [k, v] of Object.entries(SITE.contact || {})) sql.push(`INSERT INTO site_settings (key,value) VALUES ('contact.${k}',${q(v) === 'NULL' ? "''" : q(v)});`);
sql.push(`INSERT INTO site_settings (key,value) VALUES ('region',${q(SITE.region)});`);
for (const k of ['address', 'phone', 'website']) if (!SITE.contact[k]) note('site', 'contact.' + k, 'Empty in the old site (not displayed publicly).');

const PAGE_OVERRIDES = { publications: 'soon' };   // owner decision: no real publications exist yet
for (const [page, status] of Object.entries(SITE.pages || {})) {
  if (page === 'map') { note('site', 'pages.map', `Skipped on purpose (status was '${status}'); owner told us to ignore the Interactive Map section.`); continue; }
  const final = PAGE_OVERRIDES[page] || status;
  sql.push(`INSERT INTO page_status (page,status) VALUES (${q(page)},${q(final)});`);
  row('page_status', page, page, 'setting', final, final !== status ? `was '${status}' in site.js; overridden to '${final}' (owner decision)` : '');
}
(SITE.links || []).forEach((l, i) => {
  sql.push(`INSERT INTO social_links (platform,label,handle,url,description,cta,featured,sort_order) VALUES (${q(l.platform)},${q(l.label)},${q(l.handle)},${q(l.url)},${q(l.desc)},${q(l.cta)},${l.featured ? 1 : 0},${i * 10});`);
  row('social_links', l.platform, l.label, 'real', 'published', l.featured ? 'featured' : '');
});

// ---------- display settings (modal detail becomes a dedicated page) ----------
for (const m of ['publications', 'projects', 'cases', 'team']) {
  const cfg = { ...SETTINGS[m] };
  if (cfg.detail === 'modal') cfg.detail = 'page';
  sql.push(`INSERT INTO display_settings (module,config) VALUES (${q(m)},${j(cfg)});`);
}
note('settings', 'loader', 'bootMinMs/viewMinMs stay as code constants (not exposed in admin); values: ' + JSON.stringify(SETTINGS.loader));

// ---------- team ----------
sql.push('-- disciplines');
const discNames = TEAM.fields, discByLower = new Map(discNames.map(d => [d.toLowerCase(), d]));
discNames.forEach((d, i) => {
  const desc = TEAM.fieldDescriptions[d];
  if (!desc) note('disciplines', d, 'No description in fieldDescriptions (will show without description until filled in admin).');
  sql.push(`INSERT INTO disciplines (name,description,sort_order) VALUES (${q(d)},${q(desc)},${i * 10});`);
});
sql.push('-- team');
function member(m, grp, idx) {
  const placeholder = emptyBracket(m.name);
  if (SKIP_REAL && !placeholder) return skipped('team/' + grp, m.name, m.name);
  const fields = [].concat(m.field || []).map(f => {
    const hit = discByLower.get(String(f).toLowerCase());
    if (!hit) note('team', m.name, `Discipline "${f}" is not in the fields list.`);
    else if (hit !== f) note('team', m.name, `Discipline "${f}" normalised to "${hit}" (case mismatch in source).`);
    return hit;
  }).filter(Boolean);
  const flat = a => (a || []).flat(Infinity);
  if (Array.isArray(m.education) && m.education.some(Array.isArray)) note('team', m.name, 'education was a nested array; flattened to a list of strings.');
  const slug = uniq(placeholder ? `placeholder-${grp}-${slugify(m.field || idx)}` : slugify(m.name.split(',')[0]));
  const photo = mediaKey(m.photo, 'team', m.name, 'image');
  const state = placeholder ? 'draft' : 'published';
  sql.push(`INSERT INTO team_members (slug,grp,name,role,photo_key,bio,education,experience,tags,email,linkedin,website,orcid,scholar,researchgate,sort_order,publish_state,is_placeholder) VALUES (${q(slug)},${q(grp)},${q(m.name)},${q(m.role)},${q(photo)},${q(m.bio)},${j(flat(m.education))},${j(flat(m.experience))},${j(m.tags)},${q(m.email)},${q(m.linkedin)},${q(m.website)},${q(m.orcid)},${q(m.scholar)},${q(m.researchgate)},${idx * 10},${q(state)},${placeholder ? 1 : 0});`);
  for (const f of fields) sql.push(`INSERT INTO member_disciplines (member_id,discipline_id) SELECT m.id,d.id FROM team_members m,disciplines d WHERE m.slug=${q(slug)} AND d.name=${q(f)};`);
  if (!placeholder) for (const k of ['bio', 'photo', 'experience']) if (!m[k]) note('team', m.name, `Empty optional field: ${k}.`);
  row('team/' + grp, slug, m.name, placeholder ? 'placeholder' : 'real', state, fields.join(', '));
}
TEAM.management.forEach((m, i) => member(m, 'management', i));
TEAM.experts.forEach((m, i) => member(m, 'expert', i));

// ---------- showcase / publications / courses ----------
const bulk = (mod, list, build) => list.forEach((it, i) => build(it, i));

sql.push('-- projects');
bulk('projects', PROJECTS, (p, i) => {
  if (SKIP_REAL && !p.sample) return skipped('projects', p.id, p.title);
  const img = mediaKey(p.image, 'projects', p.id, 'image');
  const slug = uniq(slugify(p.title.replace(/\(.*\)/, '')));
  const state = p.sample ? 'draft' : 'published';
  for (const k of ['client', 'location', 'year']) if (emptyBracket(p[k])) note('projects', p.id, `Placeholder value in ${k}: ${p[k]}`);
  sql.push(`INSERT INTO projects (legacy_id,slug,title,pillar,area,client,location,year,summary,deliverables,tags,image_key,caption,feature,feature_visible,files,links,blocks,display_status,is_sample,sort_order,publish_state) VALUES (${q(p.id)},${q(slug)},${q(p.title)},${q(p.pillar)},${q(p.area)},${q(p.client)},${q(p.location)},${q(p.year)},${q(p.summary && p.summary.trim())},${j(p.deliverables)},${j(p.tags)},${q(img)},${q(p.caption)},${p.feature ? j(p.feature) : 'NULL'},${img ? 0 : 1},${j(fileList(p.files, 'projects', p.id))},${j(linkList(p.link, p.links, 'projects', p.id))},'[]',${q(p.status === 'soon' ? 'soon' : null)},${p.sample ? 1 : 0},${i * 10},${q(state)});`);
  if (p.feature && img) note('projects', p.id, 'Generated figure kept in data but hidden (feature_visible=0) because a real image exists.');
  row('projects', p.id, p.title, p.sample ? 'sample' : 'real', state, `slug: ${slug}`);
});

sql.push('-- case studies');
bulk('cases', CASES, (c, i) => {
  if (SKIP_REAL && !c.sample) return skipped('cases', c.id, c.title);
  const img = mediaKey(c.image, 'cases', c.id, 'image');
  const slug = uniq(slugify(c.title));
  const state = c.sample ? 'draft' : 'published';
  if (emptyBracket(c.client)) note('cases', c.id, `Placeholder client: ${c.client}`);
  if (emptyBracket(c.period)) note('cases', c.id, `Placeholder period: ${c.period}`);
  sql.push(`INSERT INTO case_studies (legacy_id,slug,title,pillar,client,period,context,approach,outcome,tags,image_key,caption,feature,feature_visible,files,links,blocks,display_status,is_sample,sort_order,publish_state) VALUES (${q(c.id)},${q(slug)},${q(c.title)},${q(c.pillar)},${q(c.client)},${q(c.period)},${q(c.context)},${j(c.approach)},${q(c.outcome)},${j(c.tags)},${q(img)},${q(c.caption)},${c.feature ? j(c.feature) : 'NULL'},${img ? 0 : 1},${j(fileList(c.files, 'cases', c.id))},${j(linkList(c.link, c.links, 'cases', c.id))},'[]',${q(c.status === 'soon' ? 'soon' : null)},${c.sample ? 1 : 0},${i * 10},${q(state)});`);
  row('cases', c.id, c.title, c.sample ? 'sample' : 'real', state, `slug: ${slug}`);
});

sql.push('-- publications');
bulk('publications', PUBS, (p, i) => {
  const img = mediaKey(p.image, 'publications', p.id, 'image');
  const slug = uniq(slugify(p.id));
  const blocks = (p.body ? p.body.split(/\n\n+/) : []).map(t => ({ type: 'paragraph', text: t.trim() }));
  const state = p.sample ? 'draft' : 'published';
  if (!p.body) note('publications', p.id, 'No body (detail page will show the summary).');
  if (emptyBracket(p.authors) || emptyBracket(p.citation)) note('publications', p.id, 'Placeholder authors/citation text.');
  sql.push(`INSERT INTO publications (legacy_id,slug,title,type,date,authors,summary,blocks,citation,tags,image_key,feature,feature_visible,files,links,featured,display_status,is_sample,sort_order,publish_state) VALUES (${q(p.id)},${q(slug)},${q(p.title)},${q(p.type)},${q(p.date)},${q(p.authors)},${q(p.summary)},${j(blocks)},${q(p.citation)},${j(p.tags)},${q(img)},${p.feature ? j(p.feature) : 'NULL'},${img ? 0 : 1},${j(fileList(p.files, 'publications', p.id))},${j(linkList(p.link, null, 'publications', p.id))},${p.featured ? 1 : 0},${q(p.status === 'soon' ? 'soon' : null)},${p.sample ? 1 : 0},${i * 10},${q(state)});`);
  row('publications', p.id, p.title, p.status === 'soon' ? 'sample + coming soon' : 'sample', state, `type: ${p.type}`);
});

sql.push('-- courses');
bulk('courses', COURSES, (c, i) => {
  if (SKIP_REAL) return skipped('courses', c.id, c.title);
  const img = mediaKey(c.image, 'courses', c.id, 'image');
  if (!c.access_url) note('courses', c.id, `access_url is empty (${c.type}); detail page must show an "access not available yet" state instead of a dead button.`);
  if (!c.image) note('courses', c.id, 'No image (built-in placeholder will be used).');
  sql.push(`INSERT INTO courses (slug,title,category,access_type,format,level,duration,summary,description,learning_outcomes,audience,provider,price,visitors_manual,buyers_manual,access_url,image_key,sort_order,publish_state) VALUES (${q(c.id)},${q(c.title)},${q(c.category)},${q(c.type)},${q(c.format)},${q(c.level)},${q(c.duration)},${q(c.summary)},${q(c.description)},${j(c.learning_outcomes)},${q(c.audience)},${q(c.provider)},${q(c.price)},${n(c.visitors)},${n(c.buyers)},${q(c.access_url)},${q(img)},${i * 10},'published');`);
  row('courses', c.id, c.title, 'real', 'published', c.type);
});

// ---------- write outputs ----------
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'seed.sql'), sql.join('\n') + '\n');

const esc = s => String(s).replace(/\|/g, '\\|');
const count = (m, c) => rows.filter(r => r.mod.startsWith(m) && r.cls.startsWith(c)).length;
let md = '# Spectra CC: content migration report\n\n';
md += `Source: old static site (${ROOT}). Generated by scripts/build-seed.mjs.\n\nInteractive Map (map.js, geo/, Leaflet) is excluded by owner decision.\n\n`;
md += '## Summary\n\n| Module | Real | Sample / placeholder | Total |\n|---|---|---|---|\n';
for (const m of ['team/management', 'team/expert', 'projects', 'cases', 'publications', 'courses']) {
  const all = rows.filter(r => r.mod === m), real = all.filter(r => r.cls === 'real').length;
  md += `| ${m} | ${real} ${SKIP_REAL ? '(skipped)' : ''} | ${all.length - real} | ${all.length} |\n`;
}
md += '\nSample and placeholder records are imported as **draft** (never public). Real records are skipped by owner decision (KEEP_REAL=1 imports them as published).\n\n## Mapping table\n\n| Module | Old id / key | Title | Class | State | Note |\n|---|---|---|---|---|---|\n';
for (const r of rows) md += `| ${r.mod} | ${esc(r.id)} | ${esc(r.title)} | ${r.cls} | ${r.state} | ${esc(r.extra)} |\n`;
md += '\n## Media\n\nLocal media is not copied into this deployment. Add public URLs for media in Admin.\n';
md += '\n## Issues found while migrating\n\n';
for (const i of issues) md += `- **${i.mod}** \`${i.id}\`: ${i.msg}\n`;
fs.writeFileSync(path.join(OUT, 'migration-report.md'), md);
console.log(`seed.sql: ${sql.length} statements | records: ${rows.length} | local media assets are not imported | issues: ${issues.length}`);
