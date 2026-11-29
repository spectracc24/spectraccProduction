import Link from 'next/link';
export const metadata = { title: 'Page not found', robots: { index: false } };
// Shown for any address that does not exist. Same look as the rest of the site, with a way back.
export default function NotFound() {
  return (<main className="view" style={{ minHeight: '70vh', display: 'grid', placeItems: 'center', padding: '48px 20px' }}><div className="soon-card">
    <p className="eyebrow">Error 404</p><h1>Page not found</h1><p>The page you are looking for does not exist or may have moved.</p><Link className="btn btn-p" href="/">Back to home</Link></div></main>);
}
