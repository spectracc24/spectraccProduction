import type { Metadata } from 'next';
import { ContactContent } from '@/components/ContactContent';
import { ContactMail, ContactInfo } from '@/components/ContactParts';
import { FindGrid } from '@/components/FindGrid';
import { getSite } from '@/lib/db';
export const metadata: Metadata = { title: 'Contact', description: 'Contact Spectra Citra Cendekia and find us online.' };
export const dynamic = 'force-dynamic';
export default async function ContactPage() {
  const { settings, links } = await getSite();
  const find = links.filter(l => l.platform && l.url);
  const rows = [['pin', 'Address', 'contact.address'], ['phone', 'Phone', 'contact.phone'], ['globe', 'Website', 'contact.website']]
    .filter(r => settings[r[2]]).map(r => ({ icon: r[0], label: r[1], value: settings[r[2]] }));
  const region = settings['region'] || 'Kubu Raya, West Kalimantan, Indonesia';
  return <main className="view"><ContactContent mail={<ContactMail email={settings['contact.email'] || ''} />} info={<ContactInfo rows={rows} region={region} />} find={<FindGrid links={find} />} hasFind={find.length > 0} /></main>;
}
