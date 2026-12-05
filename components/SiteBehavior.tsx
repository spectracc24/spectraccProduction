'use client';
import { useEffect, useLayoutEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';

/* Port of the behaviour of the original static site (script.js), so the public pages feel exactly the same:
   - a thin progress bar at the very top while a page is being fetched (the old #topbar),
   - a short fade/slide-in of the new page (.route-enter, 480 ms),
   - content blocks that fade in as they scroll into view (.motion-item / .motion-visible),
   - a small press feedback on buttons and cards (.tap-feedback),
   - scrolling: every page change starts at the top at once (no long animated scroll across the old page); only the
     shortcuts "Our Team" and "Find us" glide down to their section afterwards, as the old site did.
   Nothing here changes what is rendered; it only toggles the same CSS classes the old site toggled. */

const TARGETS = '.sec-h, .pillar, .ct-mail, .ct-step, .item, .member, .course-card, .find-card, .project-card, .case-card, .pub-card, .team-card, .map-panel, .node, .two > div, .course-detail-section, .course-access-panel';
const CONTROLS = '.btn, .icon-btn, button, .course-card, .find-card, .stg, [role="tab"]';
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let io: IntersectionObserver | null = null;
function enhance(host: Element | null) {
  if (!host) return;
  const items = host.querySelectorAll<HTMLElement>(TARGETS);
  if (!reduced() && 'IntersectionObserver' in window) {
    if (!io) io = new IntersectionObserver(es => { es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('motion-visible'); io!.unobserve(e.target); } }); }, { threshold: 0.08, rootMargin: '0px 0px -36px 0px' });
    items.forEach(el => { if (!el.classList.contains('motion-visible') && !el.classList.contains('motion-item')) { el.classList.add('motion-item'); io!.observe(el); } });
  } else items.forEach(el => el.classList.add('motion-visible'));
}
function glideTo(hash: string) {
  const el = hash ? document.getElementById(hash) : null; if (!el) return;
  el.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' });
}

export function SiteBehavior() {
  const path = usePathname(), bar = useRef<HTMLDivElement>(null), fill = useRef<HTMLElement>(null);
  const t = useRef<{ timer?: ReturnType<typeof setInterval>; guard?: ReturnType<typeof setTimeout>; busy: boolean; w: number; first: boolean; popped: boolean }>({ busy: false, w: 0, first: true, popped: false });

  const start = () => {
    const s = t.current, b = bar.current, f = fill.current; if (!b || !f) return;
    clearInterval(s.timer); clearTimeout(s.guard); s.busy = true; s.w = 8; f.style.width = '8%'; b.classList.add('on');
    s.timer = setInterval(() => { s.w = Math.min(88, s.w + (90 - s.w) * 0.12); f.style.width = s.w + '%'; }, 220);
    s.guard = setTimeout(() => done(), 8000);   // never leave the bar hanging if a click did not lead to a new page
  };
  const done = () => {
    const s = t.current, b = bar.current, f = fill.current; if (!b || !f || !s.busy) return;
    s.busy = false; clearInterval(s.timer); clearTimeout(s.guard); f.style.width = '100%';
    setTimeout(() => { b.classList.remove('on'); setTimeout(() => { if (!s.busy) f.style.width = '0%'; }, 260); }, 220);
  };

  // global listeners (once)
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const el = e.target as Element | null;
      const control = el?.closest(CONTROLS) as HTMLButtonElement | null;
      if (control && !control.disabled && !reduced()) {
        control.classList.remove('tap-feedback'); void control.offsetWidth; control.classList.add('tap-feedback');
        setTimeout(() => control.classList.remove('tap-feedback'), 360);
      }
      const a = el?.closest('a[href]') as HTMLAnchorElement | null;
      if (!a || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target === '_blank' || a.hasAttribute('download')) return;
      let u: URL; try { u = new URL(a.href, location.href); } catch { return; }
      if (u.origin !== location.origin) return;
      if (u.pathname === location.pathname && u.search === location.search) {
        // same page: a link to a section glides there (the URL is updated by the link itself)
        if (u.hash) setTimeout(() => glideTo(u.hash.slice(1)), 30);
        return;
      }
      start();   // a different page: show the progress bar until it arrives
    };
    const onPop = () => { t.current.popped = true; };
    document.addEventListener('click', onClick, true); window.addEventListener('popstate', onPop);   // capture phase: next/link calls preventDefault before a bubbling listener would run
    // new blocks that React adds later (filters, "Show more", search) get the same reveal
    let raf = 0; const mo = new MutationObserver(() => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => enhance(document.querySelector('main'))); });
    mo.observe(document.body, { childList: true, subtree: true });
    return () => { document.removeEventListener('click', onClick, true); window.removeEventListener('popstate', onPop); mo.disconnect(); cancelAnimationFrame(raf); };
  }, []);

  // every time the page changes (runs before the browser paints, so nothing flashes)
  useLayoutEffect(() => {
    const s = t.current, main = document.querySelector<HTMLElement>('main.view');
    enhance(main);
    if (s.first) {   // the first load sits behind the loading screen: no entrance animation, no scrolling
      s.first = false;
      const h = location.hash.slice(1); if (h) setTimeout(() => glideTo(h), 900);
      return;
    }
    if (main && !reduced()) {
      main.classList.remove('route-enter'); void main.offsetWidth; main.classList.add('route-enter');
      setTimeout(() => main.classList.remove('route-enter'), 720);
    }
    if (s.popped) s.popped = false;                                     // back/forward: the browser restores the position
    else {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });   // always jump, never animate across the old page
      const h = location.hash.slice(1); if (h) requestAnimationFrame(() => requestAnimationFrame(() => glideTo(h)));
    }
    done();
  }, [path]);

  useEffect(() => () => { clearInterval(t.current.timer); clearTimeout(t.current.guard); }, []);
  return (<div id="topbar" ref={bar} aria-hidden="true"><i ref={fill} /></div>);
}
