'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
const ITEMS: [string, string, string][] = [['/admin','Overview','⌂'],['/admin/team','Our team','◉'],['/admin/disciplines','Disciplines','◇'],['/admin/cases','Case studies','▤'],['/admin/projects','Projects','▧'],['/admin/publications','Publications','▥'],['/admin/courses','Courses','▣'],['/admin/reviews','Reviews','★'],['/admin/settings','Settings','⚙']];
export function AdminNav() {
 const p=usePathname();
 return <nav className="adm-nav" aria-label="Admin navigation"><span className="adm-nav-label">WORKSPACE</span>{ITEMS.map(([href,label,icon])=><Link key={href} href={href} aria-current={(href==='/admin'?p===href:p.startsWith(href))?'page':undefined}><span className="adm-nav-icon" aria-hidden="true">{icon}</span><span>{label}</span></Link>)}</nav>;
}
