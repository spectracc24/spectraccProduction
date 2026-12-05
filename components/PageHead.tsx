import Link from 'next/link';
export function PageHead({ title, lead, current, rings = [[200,135],[160,106],[120,78],[80,50],[40,22]], eyebrow = 'Showcase', subnav = true }: { title: string; lead: string; current?: 'case-studies' | 'projects' | 'publications'; rings?: number[][]; eyebrow?: string; subnav?: boolean }) {
  const tabs = [['/case-studies', 'Case Studies', 'case-studies'], ['/projects', 'Projects', 'projects'], ['/publications', 'Publications', 'publications']];
  return (
    <section className="page-head">
      <svg className="art" viewBox="0 0 520 300" fill="none" stroke="#168C91" strokeWidth={1.3} aria-hidden="true">
        {rings.map(([rx, ry]) => <ellipse key={rx} cx="330" cy="150" rx={rx} ry={ry} />)}
      </svg>
      <div className="wrap"><p className="eyebrow">{eyebrow}</p><h1>{title}</h1><p>{lead}</p>
        {subnav && <div className="subnav">{tabs.map(([h, l, k]) => <Link key={h} href={h} aria-current={k === current ? 'page' : undefined}>{l}</Link>)}</div>}</div>
    </section>
  );
}
