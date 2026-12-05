// The "Course Library" header. In the original site it sits above BOTH the catalog and a course's detail view.
export function CourseHead() {
  return (
    <section className="page-head">
      <svg className="art" viewBox="0 0 520 300" fill="none" stroke="#168C91" strokeWidth={1.3} aria-hidden="true">
        {[[200, 135], [160, 106], [120, 78], [80, 50]].map(([rx, ry]) => <ellipse key={rx} cx="330" cy="150" rx={rx} ry={ry} />)}</svg>
      <div className="wrap"><p className="eyebrow">Learning &amp; knowledge</p><h1>Course Library</h1><p>Explore learning resources, practical courses, and knowledge materials curated by Spectra CC.</p></div>
    </section>
  );
}
