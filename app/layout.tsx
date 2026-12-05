import type { Metadata } from 'next';
import './globals.css';
import { Sprite } from '@/components/Sprite';
import { LEGACY_HASH_SCRIPT } from '@/lib/legacy-hash';
import { getSite, SITE_DEFAULTS } from '@/lib/db';
import { getCloudflareContext } from '@opennextjs/cloudflare';

export async function generateMetadata(): Promise<Metadata> {
  const { settings } = await getSite(), { env } = await getCloudflareContext({ async: true });
  let metadataBase: URL | undefined; try { metadataBase = env.SITE_URL ? new URL(env.SITE_URL) : undefined; } catch { }
  return { metadataBase, title: { default: settings['meta.title'] || SITE_DEFAULTS.title, template: '%s | Spectra Citra Cendekia' }, description: settings['meta.description'] || SITE_DEFAULTS.description, icons: { icon: '/img/favicon.svg' } };
}
export const viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover' } as const;   // one viewport tag (it used to be emitted twice)
export const dynamic = 'force-dynamic';

const THEME = `try{var t=localStorage.getItem('scc-theme');if(t==='dark'||t==='light')document.documentElement.setAttribute('data-theme',t)}catch(e){}`;
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Manrope:wght@500;700;800&display=swap" />
        <script dangerouslySetInnerHTML={{ __html: THEME }} />
        <script dangerouslySetInnerHTML={{ __html: LEGACY_HASH_SCRIPT }} />
        <style>{`#boot{position:fixed;inset:0;z-index:999;background:#17324D}html.booting{overflow:hidden}`}</style>
        <noscript><style>{`#boot{display:none!important}html.booting{overflow:auto}`}</style></noscript>
      </head>
      <body>
        <Sprite />
        {children}
      </body>
    </html>
  );
}
