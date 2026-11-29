import Link from 'next/link';
import { Logo } from './Logo';
import { Icon } from './Icon';
import { BRAND_KEYS } from './sprite';
import type { PageStatus } from '@/lib/db';

export function SiteFooter({ status, links, region }: { status: Record<string, PageStatus>; links: Record<string, string | number>[]; region: string }) {
  const show = (p?: string) => !p || status[p] !== 'hidden';
  const soc = links.filter(l => l.url);
  return (
    <footer className="ftr"><div className="rule3 rev" /><div className="wrap">
      <div><Logo rev /><p className="tag-line">Turning Spatial Insight into Practical Solutions.</p><p>Geospatial Services · Applied Studies · Training</p>
        {soc.length > 0 && <div className="soc-row">{soc.map(l => (
          <a key={String(l.platform)} className="soc" href={String(l.url)} target="_blank" rel="noopener noreferrer" aria-label={String(l.label || l.platform)}>
            {BRAND_KEYS.includes(String(l.platform)) ? <Icon n={String(l.platform)} brand /> : <Icon n="globe" />}</a>))}</div>}
      </div>
      <div><h4>Explore</h4><ul>
        <li><Link href="/">Home</Link></li><li><Link href="/about">About Us</Link></li>
        {show('team') && <li><Link href="/team">Our Team</Link></li>}
        <li><Link href="/contact">Contact</Link></li><li><Link href="/find-us">Find us</Link></li></ul></div>
      <div><h4>Showcase</h4><ul>
        {show('case-studies') && <li><Link href="/case-studies">Case Studies</Link></li>}
        {show('projects') && <li><Link href="/projects">Projects</Link></li>}
        {show('publications') && <li><Link href="/publications">Publications</Link></li>}
        {show('courses') && <li><Link href="/courses">Course</Link></li>}</ul></div>
      <div><h4>Who we are</h4><p>Spectra Citra Cendekia</p><p>Legal registration AHU-015113.AH.01.30 Year 2025</p><p>{region}</p></div>
    </div><div className="legal"><div className="wrap">© 2026 Spectra Citra Cendekia. All rights reserved.</div></div></footer>
  );
}
