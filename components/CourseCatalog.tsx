'use client';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { Icon } from './Icon';
import { Stars } from './Stars';
import type { Course } from '@/lib/db';

function Card({ c }: { c: Course }) {
  const paid = c.access_type === 'paid';
  const count = paid ? `${c.buyers_manual || 0} buyers` : `${c.visitors_manual || 0} visitors`;
  return (<Link className="course-card" href={`/courses/${c.slug}`}>
    <div className="course-card-media">
      {c.image ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={c.image} alt={c.title} loading="lazy" /> : <div className="course-placeholder"><span>COURSE IMAGE</span><small>Image area</small></div>}
      <span className={`course-access ${paid ? 'paid' : 'free'}`}>{paid ? 'Paid' : 'Free'}</span></div>
    <div className="course-card-body"><div className="course-card-meta"><span>{c.category || 'Learning'}</span><span>{c.format || 'Course'}</span></div>
      <h3>{c.title}</h3>
      {!!c.rating_count && <div className="rv-card-rating"><Stars value={c.rating_avg || 0} /><b>{(c.rating_avg || 0).toFixed(1)}</b><span>({c.rating_count})</span></div>}
      <p>{c.summary || ''}</p>
      <div className="course-card-foot"><span>{count}</span><span className="course-open">View course <Icon n="arrow" /></span></div></div>
  </Link>);
}

export function CourseCatalog({ courses }: { courses: Course[] }) {
  const [q, setQ] = useState(''), [cat, setCat] = useState('All'), [type, setType] = useState('all');
  const cats = useMemo(() => ['All', ...Array.from(new Set(courses.map(c => c.category).filter(Boolean))).sort()], [courses]);
  const list = useMemo(() => {
    const ql = q.trim().toLowerCase();
    return courses.filter(c => (cat === 'All' || c.category === cat) && (type === 'all' || c.access_type === type) &&
      (!ql || [c.title, c.category, c.summary, c.format, c.level].join(' ').toLowerCase().includes(ql)));
  }, [courses, q, cat, type]);
  return (<>
    <div className="course-toolbar">
      <label className="course-search"><span className="sr-only">Search courses</span><Icon n="search" /><input type="search" placeholder="Search courses, topics, or skills…" value={q} onChange={e => setQ(e.target.value)} /></label>
      <label className="course-filter"><span>Category</span><select value={cat} onChange={e => setCat(e.target.value)}>{cats.map(c => <option key={c} value={c}>{c}</option>)}</select></label>
      <label className="course-filter"><span>Access</span><select value={type} onChange={e => setType(e.target.value)}><option value="all">All access</option><option value="free">Free</option><option value="paid">Paid</option></select></label>
    </div>
    <div className="course-results-line"><span>{list.length} {list.length === 1 ? 'learning resource' : 'learning resources'}</span><span>Curated learning resources by Spectra CC</span></div>
    <div className="course-grid">{list.length ? list.map(c => <Card key={c.slug} c={c} />) :
      <div className="course-empty"><span className="ico"><Icon n="search" /></span><h3>{courses.length ? 'No courses found' : 'No courses yet'}</h3><p>{courses.length ? 'Try another keyword or change the filters.' : 'Learning resources will appear here once they are published.'}</p></div>}</div>
  </>);
}
