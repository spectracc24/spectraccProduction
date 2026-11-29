'use client';
import { useRouter } from 'next/navigation';
export function LogoutButton() {
  const router = useRouter();
  return <button className="btn btn-o" type="button" onClick={async () => { await fetch('/api/admin/logout', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}', credentials: 'same-origin' }); router.replace('/admin/login'); router.refresh(); }}>Sign out</button>;
}
