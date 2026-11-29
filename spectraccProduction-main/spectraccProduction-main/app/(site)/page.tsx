import type { Metadata } from 'next';
import { HomeContent } from '@/components/HomeContent';
import { getSite, SITE_DEFAULTS } from '@/lib/db';
export const dynamic = 'force-dynamic';
export async function generateMetadata(): Promise<Metadata> {
  const { settings } = await getSite();
  return { title: { absolute: settings['meta.title'] || SITE_DEFAULTS.title }, description: settings['meta.description'] || SITE_DEFAULTS.description };
}
export default function Home() { return <main className="view"><HomeContent /></main>; }
