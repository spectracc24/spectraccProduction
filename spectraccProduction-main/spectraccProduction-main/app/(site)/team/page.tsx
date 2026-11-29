import { redirect } from 'next/navigation';
import { gate } from '@/lib/guard';
// "Our Team" lives inside About (as on the old site). This route keeps the old #team link and the page_status flag working without duplicating content.
export const dynamic = 'force-dynamic';
export default async function TeamRoute() {
  const blocked = await gate('team', 'Our Team'); if (blocked) return blocked;
  redirect('/about#team-section');
}
