'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Stars } from './Stars';
import type { ReviewSummary, PublicReview, OwnReview } from '@/lib/db';

type Me = { email: string; name: string | null } | null;
type Props = { slug: string; siteKey: string; summary: ReviewSummary; reviews: PublicReview[]; me: Me; own: OwnReview | null };
type TsApi = { render: (el: HTMLElement, o: Record<string, unknown>) => string; reset: (id?: string) => void; remove: (id?: string) => void };
const ts = () => (window as unknown as { turnstile?: TsApi }).turnstile;
const COMMENT_MAX = 1000, NAME_MIN = 2, NAME_MAX = 40, RESEND_SECONDS = 45;
const fmt = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

async function post(url: string, method: 'POST' | 'DELETE', body?: unknown) {
  const r = await fetch(url, { method, credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body ?? {}) });
  return { ok: r.ok, status: r.status, data: (await r.json().catch(() => ({}))) as { error?: string; field?: string; displayName?: string | null } };
}

/* ---------- step 1: email  ->  step 2: 6-digit code ---------- */
function SignIn({ siteKey }: { siteKey: string }) {
  const router = useRouter(), box = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState<'email' | 'code'>('email'), [email, setEmail] = useState(''), [code, setCode] = useState(''), [token, setToken] = useState('');
  const [err, setErr] = useState(''), [busy, setBusy] = useState(false), [wait, setWait] = useState(0);
  const wid = useRef<string | undefined>(undefined);

  useEffect(() => {              // Cloudflare Turnstile, only while the email step is visible
    if (step !== 'email' || !siteKey) return;
    let gone = false;
    const mount = () => { if (gone || !box.current || !ts() || wid.current) return; wid.current = ts()!.render(box.current, { sitekey: siteKey, callback: (t: string) => setToken(t), 'expired-callback': () => setToken(''), 'error-callback': () => setToken('') }); };
    if (ts()) mount(); else {
      let s = document.getElementById('cf-turnstile') as HTMLScriptElement | null;
      if (!s) { s = document.createElement('script'); s.id = 'cf-turnstile'; s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'; s.async = true; document.head.appendChild(s); }
      s.addEventListener('load', mount);
    }
    return () => { gone = true; if (wid.current) { try { ts()?.remove(wid.current); } catch { /* widget already gone */ } wid.current = undefined; } setToken(''); };
  }, [step, siteKey]);

  useEffect(() => { if (wait <= 0) return; const t = setTimeout(() => setWait(wait - 1), 1000); return () => clearTimeout(t); }, [wait]);

  async function sendCode(e: React.FormEvent) {
    e.preventDefault(); setErr(''); setBusy(true);
    const r = await post('/api/reviews/otp/request', 'POST', { email, turnstileToken: token });
    setBusy(false);
    if (r.ok) { setStep('code'); setCode(''); setWait(RESEND_SECONDS); return; }
    setErr(r.data.error || 'Could not send the code.'); setToken(''); if (wid.current) ts()?.reset(wid.current);
  }
  async function verify(e: React.FormEvent) {
    e.preventDefault(); setErr(''); setBusy(true);
    const r = await post('/api/reviews/otp/verify', 'POST', { email, code });
    if (r.ok) { router.refresh(); return; }    // the page re-renders with the signed-in form
    setBusy(false); setErr(r.data.error || 'Verification failed.'); setCode('');
  }

  return (<div className="rv-panel">
    <h3>Sign in to rate or comment</h3>
    {step === 'email' ? (<form onSubmit={sendCode} noValidate>
      <p className="rv-hint">No registration needed. Enter your email (Gmail, Outlook, Yahoo, or any other) and we will send you a 6-digit code.</p>
      <label className="rv-f"><span>Email address</span><input type="email" inputMode="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" /></label>
      <div ref={box} className="rv-ts" />
      {!siteKey && <p className="rv-err" role="alert">Sign-in is temporarily unavailable.</p>}
      {err && <p className="rv-err" role="alert">{err}</p>}
      <button className="btn btn-p" type="submit" disabled={busy || !email || !token}>{busy ? 'Sending…' : 'Send me a code'}</button>
    </form>) : (<form onSubmit={verify} noValidate>
      <p className="rv-hint" role="status">We sent a 6-digit code to <b>{email}</b>. It is valid for 10 minutes. Check your spam folder if you do not see it.</p>
      <label className="rv-f"><span>6-digit code</span><input className="rv-code" inputMode="numeric" pattern="[0-9]*" autoComplete="one-time-code" maxLength={6} autoFocus required value={code} onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="123456" /></label>
      {err && <p className="rv-err" role="alert">{err}</p>}
      <div className="rv-row">
        <button className="btn btn-p" type="submit" disabled={busy || code.length !== 6}>{busy ? 'Checking…' : 'Verify'}</button>
        <button className="btn btn-o" type="button" disabled={wait > 0} onClick={() => { setErr(''); setStep('email'); }}>{wait > 0 ? `Send a new code (${wait}s)` : 'Send a new code'}</button>
      </div>
    </form>)}
  </div>);
}

/* ---------- signed in: rating + comment ---------- */
function ReviewForm({ slug, me, own }: { slug: string; me: NonNullable<Me>; own: OwnReview | null }) {
  const router = useRouter();
  const [rating, setRating] = useState(own?.rating ?? 0), [hover, setHover] = useState(0), [name, setName] = useState(own?.name ?? me.name ?? '');
  const [comment, setComment] = useState(own?.comment ?? ''), [busy, setBusy] = useState(false), [err, setErr] = useState(''), [ok, setOk] = useState('');
  const shown = hover || rating;

  async function save(e: React.FormEvent) {
    e.preventDefault(); setErr(''); setOk('');
    if (!rating) { setErr('Please choose a rating from 1 to 5 stars.'); return; }
    setBusy(true);
    const r = await post(`/api/courses/${encodeURIComponent(slug)}/review`, 'POST', { rating, name, comment });
    setBusy(false);
    if (r.ok) { setOk(own ? 'Your review has been updated.' : 'Thank you! Your review has been posted.'); router.refresh(); return; }
    if (r.status === 401) { router.refresh(); return; }
    setErr(r.data.error || 'Could not save your review.');
  }
  async function remove() {
    if (!confirm('Delete your review of this course?')) return;
    setBusy(true); setErr(''); setOk('');
    const r = await post(`/api/courses/${encodeURIComponent(slug)}/review`, 'DELETE');
    setBusy(false);
    if (r.ok) { setRating(0); setComment(''); setOk('Your review has been deleted.'); router.refresh(); } else setErr(r.data.error || 'Could not delete your review.');
  }
  async function signOut() { await post('/api/reviews/logout', 'POST'); router.refresh(); }

  return (<form className="rv-panel" onSubmit={save} noValidate>
    <div className="rv-who"><span>Signed in as <b>{me.email}</b></span><button type="button" className="rv-link" onClick={signOut}>Sign out</button></div>
    <h3>{own ? 'Your review' : 'Rate this course'}</h3>
    {own?.status === 'hidden' && <p className="rv-hint" role="status">Your review is currently hidden by a moderator. Only you can see it.</p>}
    <fieldset className="rv-pick"><legend>Your rating</legend>
      <div className="rv-pick-row" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map(n => (<label key={n} className={n <= shown ? 'on' : ''} onMouseEnter={() => setHover(n)}>
          <input type="radio" name="rating" value={n} checked={rating === n} onChange={() => setRating(n)} /><span aria-hidden="true">★</span><span className="sr-only">{n} {n === 1 ? 'star' : 'stars'}</span></label>))}
        <span className="rv-pick-text" aria-live="polite">{shown ? ['', 'Poor', 'Fair', 'Good', 'Very good', 'Excellent'][shown] : 'Select a rating'}</span>
      </div></fieldset>
    <label className="rv-f"><span>Display name <small>(shown publicly)</small></span><input value={name} minLength={NAME_MIN} maxLength={NAME_MAX} required autoComplete="nickname" onChange={e => setName(e.target.value)} placeholder="e.g. Rina" /></label>
    <label className="rv-f"><span>Comment <small>(optional)</small></span><textarea rows={4} maxLength={COMMENT_MAX} value={comment} onChange={e => setComment(e.target.value)} placeholder="What did you think of this course?" /><small className="rv-count">{comment.length}/{COMMENT_MAX}</small></label>
    <p className="rv-hint">Your email address is never shown publicly.</p>
    {err && <p className="rv-err" role="alert">{err}</p>}{ok && <p className="rv-ok" role="status">{ok}</p>}
    <div className="rv-row">
      <button className="btn btn-p" type="submit" disabled={busy}>{busy ? 'Saving…' : own ? 'Update review' : 'Post review'}</button>
      {own && <button className="btn btn-o" type="button" disabled={busy} onClick={remove}>Delete my review</button>}
    </div>
  </form>);
}

export function CourseReviews({ slug, siteKey, summary, reviews, me, own }: Props) {
  const max = Math.max(1, ...summary.dist);
  return (<section className="course-detail-section rv" id="reviews" aria-labelledby="rv-h">
    <h2 id="rv-h">Ratings &amp; reviews</h2>
    {summary.count ? (<div className="rv-sum">
      <div className="rv-avg"><b>{summary.avg.toFixed(1)}</b><Stars value={summary.avg} /><span>{summary.count} {summary.count === 1 ? 'rating' : 'ratings'}</span></div>
      <ul className="rv-dist" aria-label="Rating breakdown">{[5, 4, 3, 2, 1].map(n => (<li key={n}><span>{n} ★</span><span className="rv-bar"><i style={{ width: `${(summary.dist[n - 1] / max) * 100}%` }} /></span><span>{summary.dist[n - 1]}</span></li>))}</ul>
    </div>) : <p className="muted">No reviews yet. Be the first to rate this course.</p>}
    {me ? <ReviewForm slug={slug} me={me} own={own} /> : <SignIn siteKey={siteKey} />}
    {reviews.length > 0 && <ul className="rv-list">{reviews.map(r => (<li key={r.id}>
      <div className="rv-item-h"><b>{r.name}</b><Stars value={r.rating} /><time dateTime={r.created_at}>{fmt(r.created_at)}</time></div>
      {r.comment && <p>{r.comment}</p>}</li>))}</ul>}
  </section>);
}
