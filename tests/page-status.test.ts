// A page whose status is "soon" or "hidden" must not leak ANY content of its items: not in the body and not in <head> metadata.
import { ok, done, d1, call, page, signIn } from './helpers.ts';
await signIn();
const SECRET = 'RAHASIA-JUDUL-XJ29', SUMMARY = 'ringkasan-rahasia-q7w1';
const mods = [
  { pg: 'projects', base: '/api/admin/projects', pub: '/projects', body: { title: SECRET, pillar: 'Applied studies', summary: SUMMARY } },
  { pg: 'case-studies', base: '/api/admin/cases', pub: '/case-studies', body: { title: SECRET, pillar: 'Applied studies', context: SUMMARY, approach: ['a'], outcome: 'o' } },
  { pg: 'publications', base: '/api/admin/publications', pub: '/publications', body: { title: SECRET, type: 'Article', summary: SUMMARY } },
  { pg: 'courses', base: '/api/admin/courses', pub: '/courses', body: { title: SECRET, category: 'GIS', access_type: 'free', summary: SUMMARY } }
];
for (const m of mods) {
  const x = await call('POST', m.base, { ...m.body, publish_state: 'published' }); const id = x.j.id as number, slug = x.j.slug as string;
  d1(`UPDATE page_status SET status='live' WHERE page='${m.pg}'`);
  const live = await page(`${m.pub}/${slug}`); ok(`${m.pg}: live page shows the item and puts the summary in metadata`, live.status === 200 && live.html.includes(SECRET) && live.html.includes(SUMMARY), String(live.status));
  d1(`UPDATE page_status SET status='soon' WHERE page='${m.pg}'`);
  for (const path of [m.pub, `${m.pub}/${slug}`]) { const r = await page(path); ok(`${m.pg}: status "soon" leaks nothing at ${path === m.pub ? 'the list' : 'the detail URL'}`, r.status === 200 && r.html.includes('Coming soon') && !r.html.includes(SECRET) && !r.html.includes(SUMMARY), `${r.status}`); }
  d1(`UPDATE page_status SET status='hidden' WHERE page='${m.pg}'`);
  for (const path of [m.pub, `${m.pub}/${slug}`]) { const r = await page(path); ok(`${m.pg}: status "hidden" redirects at ${path === m.pub ? 'the list' : 'the detail URL'} without leaking`, r.status === 307 && !r.html.includes(SECRET) && !r.html.includes(SUMMARY), `${r.status}`); }
  d1(`UPDATE page_status SET status='live' WHERE page='${m.pg}'`);
  await call('DELETE', `${m.base}/${id}`);
}
// restore the migrated defaults
d1("UPDATE page_status SET status='soon' WHERE page='publications'");
done();
