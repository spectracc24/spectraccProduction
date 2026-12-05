import Link from 'next/link';
import { Icon } from './Icon';
export function SoonView({ title }: { title: string }) {
  return (<main className="view"><section className="sec"><div className="wrap"><div className="soon-card">
    <span className="ico"><Icon n="clock" /></span><p className="eyebrow">Coming soon</p><h1>{title}</h1>
    <p>We are still preparing this part of the site. Please check back soon, or contact us if you need something now.</p>
    <Link className="btn btn-p" href="/contact">Contact us<Icon n="arrow" /></Link></div></div></section></main>);
}
