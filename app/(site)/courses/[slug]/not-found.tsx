import Link from 'next/link';
import { Icon } from '@/components/Icon';
import { CourseHead } from '@/components/CourseHead';
// Same message as the old site, but served with a real 404 status.
export default function CourseNotFound() {
  return (<main className="view"><CourseHead /><section className="sec"><div className="wrap"><div className="course-empty"><h2>Course not found</h2>
    <p>This learning resource may have been moved or is no longer available.</p>
    <Link className="btn btn-p" href="/courses">Back to Course Library <Icon n="arrow" /></Link></div></div></section></main>);
}
