import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getCourse, getCourseReviews } from '@/lib/db';
import { getEnv } from '@/lib/auth';
import { getReviewer } from '@/lib/reviewer';
import { gate, pageLive } from '@/lib/guard';
import { paras } from '@/lib/format';
import { Icon } from '@/components/Icon';
import { CourseHead } from '@/components/CourseHead';
import { CourseReviews } from '@/components/CourseReviews';
import { Stars } from '@/components/Stars';
export const dynamic = 'force-dynamic';
type P = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  if (!(await pageLive('courses'))) return { title: 'Course', robots: { index: false } };
  const c = await getCourse((await params).slug); if (!c) return { title: 'Course not found', robots: { index: false } };
  return { title: c.title, description: c.summary?.slice(0, 160), openGraph: { title: c.title, description: c.summary ?? undefined, images: c.image ? [c.image] : undefined } };
}
export default async function CourseDetail({ params }: P) {
  const blocked = await gate('courses', 'Course'); if (blocked) return blocked;
  const c = await getCourse((await params).slug);
  if (!c) notFound();
  const env = await getEnv(), reviewer = await getReviewer(env.DB), rv = await getCourseReviews(c.id, reviewer?.id);
  const paid = c.access_type === 'paid', n = (paid ? c.buyers_manual : c.visitors_manual) || 0;
  const row = (label: string, v?: string | null) => v ? <div className="course-info-row"><span>{label}</span><b>{v}</b></div> : null;
  return (<main className="view"><CourseHead /><section className="sec"><div className="wrap">
    <Link className="course-back" href="/courses"><Icon n="arrow" /> Back to Course Library</Link>
    <div className="course-detail-layout"><article className="course-detail-main">
      <div className="course-detail-media">{c.image ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={c.image} alt={c.title} loading="lazy" decoding="async" /> : <div className="course-placeholder detail-placeholder"><span>COURSE IMAGE</span><small>Image area</small></div>}</div>
      <div className="course-detail-tags"><span>{c.category || 'Learning'}</span><span className={`course-access ${paid ? 'paid' : 'free'}`}>{paid ? 'Paid' : 'Free'}</span>{c.level && <span>{c.level}</span>}</div>
      <h1>{c.title}</h1>
      {rv.summary.count > 0 && <a className="rv-inline" href="#reviews"><Stars value={rv.summary.avg} /><b>{rv.summary.avg.toFixed(1)}</b><span>({rv.summary.count} {rv.summary.count === 1 ? 'review' : 'reviews'})</span></a>}
      <p className="course-detail-summary">{c.summary || ''}</p>
      <section className="course-detail-section"><h2>About this learning resource</h2>{paras(c.description || c.summary).map((t, i) => <p key={i}>{t}</p>)}</section>
      {c.learning_outcomes.length > 0 && <section className="course-detail-section"><h2>What you will learn</h2><ul className="course-outcomes">{c.learning_outcomes.map((x, i) => <li key={i}><Icon n="check" /><span>{x}</span></li>)}</ul></section>}
      {c.audience && <section className="course-detail-section"><h2>Who is this for?</h2><p>{c.audience}</p></section>}
      <CourseReviews slug={c.slug} siteKey={env.TURNSTILE_SITE_KEY || ''} summary={rv.summary} reviews={rv.reviews} own={rv.own}
        me={reviewer ? { email: reviewer.email, name: reviewer.display_name } : null} />
    </article>
    <aside className="course-detail-aside"><div className="course-access-panel"><p className="eyebrow">COURSE INFORMATION</p>
      {row('Access', paid ? 'Paid' : 'Free')}{row('Price', c.price)}{row('Format', c.format)}{row('Level', c.level)}{row('Duration', c.duration)}{row('Provider', c.provider)}
      <div className="course-stats"><div><b>{n.toLocaleString('en-US')}</b><span>{paid ? 'Buyers' : 'Visitors'}</span></div></div>
      <p className="course-external-note">This figure is entered manually by the Spectra CC team. It is not measured automatically.</p>
      {c.access_url ? <a className="btn btn-p course-access-btn" href={c.access_url} target="_blank" rel="noopener noreferrer">{paid ? 'Access / Purchase course' : 'Access learning resource'} <Icon n="external" /></a>
        : <div className="course-link-pending">Enrollment information is not currently available.</div>}
      <p className="course-external-note">You will be redirected to the external platform hosting this learning resource.</p></div></aside>
    </div></div></section></main>);
}
