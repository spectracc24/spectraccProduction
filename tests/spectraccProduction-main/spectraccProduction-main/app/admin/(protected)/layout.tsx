import { requireAdmin } from '@/lib/auth';
import { LogoutButton } from '@/components/admin/LogoutButton';
import { AdminNav } from '@/components/admin/AdminNav';
export const dynamic = 'force-dynamic';
export default async function Protected({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();
  return <div className="adm-shell">
    <aside className="adm-sidebar"><a className="adm-brand" href="/admin"><span className="adm-brand-mark">S</span><span><b>Spectra CC</b><small>Content management</small></span></a><AdminNav/><div className="adm-side-foot"><span>Admin workspace</span><small>Secure access · MFA enabled</small></div></aside>
    <section className="adm-main"><header className="adm-topbar"><div><span className="adm-top-eyebrow">SPECTRA CITRA CENDEKIA</span><strong>Administration</strong></div><div className="adm-user"><span className="adm-user-dot"/><span>{user.email}</span><LogoutButton /></div></header><div className="adm-body">{children}</div></section>
  </div>;
}
