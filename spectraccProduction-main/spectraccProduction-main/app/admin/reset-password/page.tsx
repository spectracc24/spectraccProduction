import { Suspense } from 'react';
import type { Metadata } from 'next';
import { ResetPasswordForm } from '@/components/admin/PasswordRecoveryForms';
export const dynamic='force-dynamic';
export const metadata: Metadata = { referrer: 'no-referrer', robots: { index: false, follow: false } };
export default function ResetPasswordPage(){return <main className="adm-center"><Suspense fallback={<div className="adm-card">Loading reset form…</div>}><ResetPasswordForm/></Suspense></main>}
