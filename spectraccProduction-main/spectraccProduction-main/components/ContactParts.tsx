'use client';
import { useRef, useState } from 'react';
import { Icon } from './Icon';

async function copy(text: string, src: HTMLElement | null): Promise<boolean> {
  try { await navigator.clipboard.writeText(text); return true; } catch {
    try { const r = document.createRange(); r.selectNodeContents(src!); const s = window.getSelection()!; s.removeAllRanges(); s.addRange(r); } catch { }
    return false;
  }
}
const BODY = ['Hello Spectra CC team,', '', 'Name:', 'Organization and role:', '', 'Project site / area:', 'Services of interest (geospatial analysis and technical support / applied studies / training):',
  'Project stage (early, mid-stage, growing organization, not sure yet):', 'Timeline or deadline:', '', 'About the project and what we would like to achieve:', '', ''].join('\r\n');

export function ContactMail({ email }: { email: string }) {
  const [msg, setMsg] = useState(''), addr = useRef<HTMLAnchorElement>(null), t = useRef<ReturnType<typeof setTimeout>>(undefined);
  if (!email) return (<div className="ct-mail"><p className="ct-k"><Icon n="mail" />Get in touch</p><p className="ct-note" style={{ margin: 0 }}>Our email address is being set up. In the meantime, please reach us through the channels below.</p>
    <div className="ct-actions"><a className="btn ct-b1" href="/find-us">Find us online<Icon n="arrow" /></a></div></div>);
  const href = `mailto:${email}?subject=${encodeURIComponent('Project inquiry for Spectra CC')}&body=${encodeURIComponent(BODY)}`;
  return (<div className="ct-mail"><p className="ct-k"><Icon n="mail" />Email us</p><a className="ct-addr" ref={addr} href={`mailto:${email}`}>{email}</a>
    <p className="ct-note">Write to us directly. The button opens your email app with a short template that you can edit.</p>
    <div className="ct-actions"><a className="btn ct-b1" href={href}><Icon n="mail" />Write an email</a>
      <button className="btn ct-b2" type="button" onClick={async () => { const ok = await copy(email, addr.current); setMsg(ok ? 'Copied' : 'Select the text and copy it manually'); clearTimeout(t.current); t.current = setTimeout(() => setMsg(''), 2200); }}><Icon n="copy" />Copy address</button>
      <span className="ct-copied" role="status" aria-live="polite">{msg}</span></div></div>);
}

export function ContactInfo({ rows, region }: { rows: { icon: string; label: string; value: string }[]; region: string }) {
  const all = [...rows, { icon: 'compass', label: 'Registered office region', value: region }];
  return (<div className="cinfo">{all.map(r => {
    const ref = { current: null as HTMLSpanElement | null };
    return (<div className="crow" key={r.label}><span className="ico"><Icon n={r.icon} /></span><div><small>{r.label}</small><span className="v" ref={el => { ref.current = el; }}>{r.value}</span></div>
      <button className="icon-btn" type="button" aria-label={`Copy ${r.label.toLowerCase()}`} onClick={() => copy(r.value, ref.current)}><Icon n="copy" /></button></div>);
  })}</div>);
}
