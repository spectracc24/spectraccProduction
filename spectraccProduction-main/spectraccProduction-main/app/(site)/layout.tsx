import { Boot } from '@/components/Boot';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { getSite } from '@/lib/db';
export const dynamic = 'force-dynamic';
// Public site chrome (loader, header, footer). The admin area has its own layout and none of this.
export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const site = await getSite();
  return (<><Boot /><SiteHeader status={site.status} />{children}<SiteFooter status={site.status} links={site.links} region={site.settings['region'] || 'Kubu Raya, West Kalimantan, Indonesia'} /></>);
}
