import { Boot } from '@/components/Boot';
import { SiteBehavior } from '@/components/SiteBehavior';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { getSite } from '@/lib/db';
export const dynamic = 'force-dynamic';
// Public site chrome (loading screen, progress bar, header, footer). The admin area has its own layout and none of this.
// The inline script locks page scrolling only while the loading screen is up. It must live here and not on <html>:
// when it was on <html> the admin pages inherited the lock and could not be scrolled at all.
export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const site = await getSite();
  return (<>
    <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('booting')" }} />
    <Boot /><SiteBehavior /><SiteHeader status={site.status} />{children}
    <SiteFooter status={site.status} links={site.links} region={site.settings['region'] || 'Kubu Raya, West Kalimantan, Indonesia'} /></>);
}
