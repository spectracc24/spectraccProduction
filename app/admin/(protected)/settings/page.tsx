import { getEnv } from '@/lib/auth';
import { SiteForm, SocialForm, PagesForm, DisplayForms, type SocialRow, type ListCfg, type TeamCfg } from '@/components/admin/SettingsForms';
import { PLATFORMS, PAGES } from '@/lib/admin/settings';
import { LIST_DEFAULTS, TEAM_DEFAULTS } from '@/lib/types';
import { parseJson } from '@/lib/format';
export const dynamic = 'force-dynamic';
export default async function SettingsAdmin() {
  const { DB } = await getEnv();
  const [s, l, p, d] = await DB.batch([DB.prepare('SELECT key,value FROM site_settings'), DB.prepare('SELECT * FROM social_links ORDER BY sort_order'), DB.prepare('SELECT page,status FROM page_status'), DB.prepare('SELECT module,config FROM display_settings')]);
  const cfg: Record<string, string> = {}; for (const r of s.results as { key: string; value: string }[]) cfg[r.key] = r.value;
  const pages: Record<string, string> = {}; for (const r of p.results as { page: string; status: string }[]) if ((PAGES as readonly string[]).includes(r.page)) pages[r.page] = r.status;
  const disp: Record<string, Record<string, unknown>> = {}; for (const r of d.results as { module: string; config: string }[]) disp[r.module] = parseJson(r.config, {});
  const links: SocialRow[] = (l.results as Record<string, string | number | null>[]).map(x => ({ platform: String(x.platform), label: String(x.label ?? ''), handle: String(x.handle ?? ''), url: String(x.url ?? ''), description: String(x.description ?? ''), cta: String(x.cta ?? ''), featured: !!x.featured }));
  const list = (m: string): ListCfg => { const c = { ...LIST_DEFAULTS, ...(disp[m] || {}) } as Record<string, unknown>; return { layout: String(c.layout), columns: Number(c.columns), filters: !!c.filters, search: !!c.search, sort: String(c.sort), pageSize: Number(c.pageSize), sampleNote: String(c.sampleNote ?? '') }; };
  const team = { ...TEAM_DEFAULTS, ...(disp.team || {}) } as TeamCfg;
  return (<main><h1>Settings</h1>
    <section className="adm-sec"><h2>Contact and site</h2><SiteForm initial={{ email: cfg['contact.email'] ?? '', phone: cfg['contact.phone'] ?? '', address: cfg['contact.address'] ?? '', website: cfg['contact.website'] ?? '', region: cfg['region'] ?? '', meta_title: cfg['meta.title'] ?? '', meta_description: cfg['meta.description'] ?? '' }} /></section>
    <section className="adm-sec"><h2>Social links</h2><SocialForm initial={links} platforms={PLATFORMS} /></section>
    <section className="adm-sec"><h2>Page visibility</h2><PagesForm initial={pages} /></section>
    <section className="adm-sec"><h2>How lists look</h2><p className="muted">Only the options you are likely to need are here. Image ratios, fitting and other visual details stay as designed.</p>
      <DisplayForms lists={[{ module: 'projects', title: 'Projects', cfg: list('projects') }, { module: 'cases', title: 'Case studies', cfg: list('cases') }, { module: 'publications', title: 'Publications', cfg: list('publications') }]} team={{ columns: Number(team.columns), showNetwork: !!team.showNetwork, showFilters: !!team.showFilters }} /></section></main>);
}
