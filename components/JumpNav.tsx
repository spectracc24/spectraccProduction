'use client';
// "Main / Our Team" buttons on the About page: smooth-scroll to a section of the same page.
export function JumpNav() {
  const jump = (id: string) => { const rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches; document.getElementById(id)?.scrollIntoView({ behavior: rm ? 'auto' : 'smooth', block: 'start' }); };
  return (<div className="subnav"><button type="button" onClick={() => jump('about-main')}>Main</button><button type="button" onClick={() => jump('team-section')}>Our Team</button></div>);
}
