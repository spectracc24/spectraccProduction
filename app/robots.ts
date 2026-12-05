import type { MetadataRoute } from 'next';
import { siteBase } from '@/lib/site-url';
export const dynamic = 'force-dynamic';
export default async function robots(): Promise<MetadataRoute.Robots> {
  const base = await siteBase();
  return { rules: [{ userAgent: '*', allow: '/', disallow: ['/admin', '/api/'] }], sitemap: `${base}/sitemap.xml` };
}
