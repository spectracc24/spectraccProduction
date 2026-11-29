export function fmtDate(d?: string | null): string {
  if (!d) return '';
  const m = String(d).match(/^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?$/);
  if (!m) return String(d);
  if (!m[2]) return m[1];
  const dt = new Date(Date.UTC(+m[1], +m[2] - 1, +(m[3] || 1)));
  return dt.toLocaleDateString('en-GB', m[3]
    ? { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }
    : { month: 'short', year: 'numeric', timeZone: 'UTC' });
}
export const paras = (t?: string | null) => String(t || '').split(/\n\s*\n/).map(p => p.trim()).filter(Boolean);
export const parseJson = <T,>(s: string | null | undefined, fallback: T): T => { try { return s ? JSON.parse(s) as T : fallback; } catch { return fallback; } };
// Media is stored externally (e.g. Google Drive). Normalize share links to usable image URLs.
export function normalizeMediaUrl(value?: string | null): string | null {
  if (!value) return null;
  const raw = value.trim();
  if (/^https?:\/\//i.test(raw)) {
    try {
      const u = new URL(raw);
      if (u.hostname === 'drive.google.com' || u.hostname === 'www.drive.google.com') {
        const id = u.pathname.match(/\/file\/d\/([^/]+)/)?.[1] || u.searchParams.get('id');
        if (id && /[A-Za-z0-9_-]{10,}/.test(id)) return `https://drive.google.com/thumbnail?id=${encodeURIComponent(id)}&sz=w1600`;
      }
      if (u.protocol === 'http:' || u.protocol === 'https:') return u.toString();
    } catch { return null; }
  }
  return null;
}
export const mediaUrl = (value?: string | null) => normalizeMediaUrl(value);
