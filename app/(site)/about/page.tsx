import type { Metadata } from 'next';
import { AboutContent } from '@/components/AboutContent';
import { TeamSection } from '@/components/TeamSection';
import { getTeam } from '@/lib/db';
export const metadata: Metadata = { title: 'About Us', description: 'About Spectra Citra Cendekia and the people and experts behind it.' };
export const dynamic = 'force-dynamic';
export default async function AboutPage() {
  const t = await getTeam();
  return <main className="view"><AboutContent team={<TeamSection management={t.management} experts={t.experts} disciplines={t.disciplines} cfg={t.cfg} />} /></main>;
}
