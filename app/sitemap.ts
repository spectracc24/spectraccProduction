import type { MetadataRoute } from 'next';
import { db, getSite } from '@/lib/db';
import { siteBase } from '@/lib/site-url';
export const dynamic = 'force-dynamic';
// Only what a visitor can actually open: live pages, published items, and never a "Coming soon" item (it has no detail page).
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [base, { status }, d] = await Promise.all([siteBase(), getSite(), db()]);
  const live = (p: string) => (status[p] || 'live') === 'live';
  const out: MetadataRoute.Sitemap = [{ url: base + '/' }, { url: base + '/about' }, { url: base + '/contact' }];
  const sections: [string, string, string][] = [['projects', 'projects', '/projects'], ['case-studies', 'case_studies', '/case-studies'], ['publications', 'publications', '/publications'], ['courses', 'courses', '/courses']];
  for (const [page, table, path] of sections) {
    if (!live(page)) continue;
    out.push({ url: base + path });
    const soon = table === 'courses' ? '' : " AND display_status IS NOT 'soon'";
    const rows = await d.prepare(`SELECT slug,updated_at FROM ${table} WHERE publish_state='published'${soon} ORDER BY sort_order`).all<{ slug: string; updated_at: string }>();
    for (const r of rows.results) out.push({ url: `${base}${path}/${r.slug}`, lastModified: new Date(r.updated_at.replace(' ', 'T') + 'Z') });
  }
  return out;
}
