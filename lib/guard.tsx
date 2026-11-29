import { redirect } from 'next/navigation';
import { getSite } from './db';
import { SoonView } from '@/components/SoonView';
// Page visibility from the admin: hidden -> back to home, soon -> "Coming soon" view, live -> render.
export async function gate(page: string, title: string) {
  const { status } = await getSite();
  const st = status[page] || 'live';
  if (st === 'hidden') redirect('/');
  if (st === 'soon') return <SoonView title={title} />;
  return null;
}

/** True only when the page is live. Detail pages use it so that metadata (title, description, image) of a page that is "soon" or "hidden" is never exposed. */
export async function pageLive(page: string): Promise<boolean> {
  const { status } = await getSite();
  return (status[page] || 'live') === 'live';
}
