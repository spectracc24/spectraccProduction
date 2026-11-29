import { redirect } from 'next/navigation';
import { LoginForm } from '@/components/admin/LoginForm';
import { getEnv, readSession } from '@/lib/auth';
export const dynamic = 'force-dynamic';
export default async function LoginPage({ searchParams }: { searchParams: Promise<{ reset?: string }> }) {
  const [env, params] = await Promise.all([getEnv(), searchParams]);
  if (await readSession(env.DB, 'full')) redirect('/admin');
  return <main className="adm-center"><LoginForm siteKey={env.TURNSTILE_SITE_KEY || ''} resetSuccess={params.reset === 'success'} /></main>;
}
