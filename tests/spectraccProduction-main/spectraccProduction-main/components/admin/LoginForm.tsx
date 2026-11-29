'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

declare global { interface Window { turnstile?: { render: (el: HTMLElement, o: Record<string, unknown>) => string; reset: (id?: string) => void }; onTurnstileLoad?: () => void } }

export function LoginForm({ siteKey, resetSuccess = false }: { siteKey: string; resetSuccess?: boolean }) {
  const router = useRouter(), box = useRef<HTMLDivElement>(null), wid = useRef<string>(undefined);
  const [step, setStep] = useState<'pw' | 'mfa'>('pw'), [token, setToken] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const [email, setEmail] = useState(''), [password, setPassword] = useState(''), [code, setCode] = useState('');

  useEffect(() => {
    if (step !== 'pw' || !siteKey) return;
    const mount = () => { if (box.current && window.turnstile && !wid.current) wid.current = window.turnstile.render(box.current, { sitekey: siteKey, callback: (t: string) => setToken(t), 'expired-callback': () => setToken(''), 'error-callback': () => setToken('') }); };
    if (window.turnstile) mount(); else {
      window.onTurnstileLoad = mount;
      if (!document.getElementById('cf-turnstile')) { const s = document.createElement('script'); s.id = 'cf-turnstile'; s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=onTurnstileLoad'; s.async = true; document.head.appendChild(s); }
    }
  }, [step, siteKey]);

  async function post(url: string, body: unknown) {
    const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), credentials: 'same-origin' });
    return { ok: r.ok, data: await r.json().catch(() => ({})) as { error?: string; restart?: boolean } };
  }
  async function submitPw(e: React.FormEvent) {
    e.preventDefault(); setErr(''); setBusy(true);
    const r = await post('/api/admin/login', { email, password, turnstileToken: token });
    setBusy(false);
    if (r.ok) { setPassword(''); setStep('mfa'); return; }
    setErr(r.data.error || 'Sign-in failed.'); setToken(''); wid.current && window.turnstile?.reset(wid.current);
  }
  async function submitMfa(e: React.FormEvent) {
    e.preventDefault(); setErr(''); setBusy(true);
    const r = await post('/api/admin/mfa', { code });
    setBusy(false);
    if (r.ok) { router.replace('/admin'); router.refresh(); return; }
    setErr(r.data.error || 'Verification failed.'); setCode('');
    if (r.data.restart) { setStep('pw'); wid.current = undefined; }
  }
  return (<div className="adm-card">
    <h1>Admin sign-in</h1>
    {resetSuccess && <p className="adm-ok" role="status">Your password has been reset. Sign in with your new password and authenticator code.</p>}
    {step === 'pw' ? (<form onSubmit={submitPw} noValidate>
      <label className="adm-f"><span>Email</span><input type="email" autoComplete="username" required value={email} onChange={e => setEmail(e.target.value)} /></label>
      <label className="adm-f"><span>Password</span><input type="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} /></label><div className="adm-forgot"><Link href="/admin/forgot-password">Forgot password?</Link></div>
      <div ref={box} className="adm-ts" />
      {!siteKey && <p className="adm-err" role="alert">Turnstile is not configured.</p>}
      {err && <p className="adm-err" role="alert">{err}</p>}
      <button className="btn btn-p" type="submit" disabled={busy || !email || !password || !token}>{busy ? 'Checking…' : 'Continue'}</button>
    </form>) : (<form onSubmit={submitMfa} noValidate>
      <p className="muted">Enter the 6-digit code from your authenticator app, or one recovery code.</p>
      <label className="adm-f"><span>Code</span><input inputMode="text" autoComplete="one-time-code" autoFocus required value={code} onChange={e => setCode(e.target.value)} /></label>
      {err && <p className="adm-err" role="alert">{err}</p>}
      <button className="btn btn-p" type="submit" disabled={busy || !code}>{busy ? 'Checking…' : 'Sign in'}</button>
    </form>)}
  </div>);
}
