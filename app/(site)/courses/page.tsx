import type { Metadata } from 'next';
import { CourseCatalog } from '@/components/CourseCatalog';
import { CourseHead } from '@/components/CourseHead';
import { listCourses } from '@/lib/db';
import { gate } from '@/lib/guard';
export const metadata: Metadata = { title: 'Course', description: 'Learning resources, practical courses, and knowledge materials curated by Spectra CC.' };
export const dynamic = 'force-dynamic';
export default async function CoursesPage() {
  const blocked = await gate('courses', 'Course'); if (blocked) return blocked;
  const courses = await listCourses();
  return (<main className="view">
    <CourseHead />
    <section className="sec"><div className="wrap">
      <div className="course-intro"><div><p className="eyebrow">Explore and learn</p><h2>Practical knowledge for better spatial work.</h2></div><p>Browse practical courses and learning materials on GIS, remote sensing, environmental topics, and related skills. Each resource is hosted on its respective platform.</p></div>
      <CourseCatalog courses={courses} /></div></section></main>);
}
