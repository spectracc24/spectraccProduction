import type { Metadata } from 'next';
import { CourseCatalog } from '@/components/CourseCatalog';
import { listCourses } from '@/lib/db';
import { gate } from '@/lib/guard';
export const metadata: Metadata = { title: 'Course Library', description: 'Learning resources, practical courses, and knowledge materials curated by Spectra CC.' };
export const dynamic = 'force-dynamic';
export default async function CoursesPage() {
  const blocked = await gate('courses', 'Course'); if (blocked) return blocked;
  const courses = await listCourses();
  return (<main className="view">
    <section className="page-head">
      <svg className="art" viewBox="0 0 520 300" fill="none" stroke="#168C91" strokeWidth={1.3} aria-hidden="true">
        {[[200,135],[160,106],[120,78],[80,50]].map(([rx, ry]) => <ellipse key={rx} cx="330" cy="150" rx={rx} ry={ry} />)}</svg>
      <div className="wrap"><p className="eyebrow">Learning &amp; knowledge</p><h1>Course Library</h1><p>Explore learning resources, practical courses, and knowledge materials curated by Spectra CC.</p></div>
    </section>
    <section className="sec"><div className="wrap">
      <div className="course-intro"><div><p className="eyebrow">Explore and learn</p><h2>Practical knowledge for better spatial work.</h2></div><p>Browse practical courses and learning materials on GIS, remote sensing, environmental topics, and related skills. Each resource is hosted on its respective platform.</p></div>
      <CourseCatalog courses={courses} /></div></section></main>);
}
