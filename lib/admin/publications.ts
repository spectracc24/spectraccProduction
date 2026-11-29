import { str, HttpError } from '../validate';
import { parseCommon, resolveSlug, flag } from './showcase';

/** Accepts 2026, 2026-03 or 2026-03-15, and rejects dates that do not exist (e.g. 2026-02-30). */
export function parseDate(b: Record<string, unknown>, f = 'date'): string | null {
  const v = str(b, f, { max: 10 }); if (!v) return null;
  const m = v.match(/^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?$/); if (!m) throw new HttpError(400, 'Use 2026, 2026-03 or 2026-03-15.', f);
  const y = +m[1], mo = m[2] ? +m[2] : 1, d = m[3] ? +m[3] : 1, t = new Date(Date.UTC(y, mo - 1, d));
  if (y < 1900 || y > 2100 || t.getUTCFullYear() !== y || t.getUTCMonth() !== mo - 1 || t.getUTCDate() !== d) throw new HttpError(400, 'This date does not exist.', f);
  return v;
}
export async function parsePublication(b: Record<string, unknown>, db: D1Database, id?: number) {
  const title = str(b, 'title', { max: 250, required: true })!;
  const { caption: _caption, ...common } = await parseCommon(b, db, ['lc', 'carbon', 'grid'] as const); void _caption;   // publications have no image caption column
  return {
    slug: await resolveSlug(db, 'publications', b, title, id), title, type: str(b, 'type', { max: 60, required: true })!, date: parseDate(b), authors: str(b, 'authors', { max: 300 }),
    summary: str(b, 'summary', { max: 1000 }), citation: str(b, 'citation', { max: 1000 }), featured: flag(b, 'featured'), ...common
  };
}
export type PublicationInput = Awaited<ReturnType<typeof parsePublication>>;
const COLS = 'slug,title,type,date,authors,summary,blocks,citation,tags,image_key,feature,feature_visible,files,links,featured,display_status,is_sample,publish_state';
const vals = (p: PublicationInput) => [p.slug, p.title, p.type, p.date, p.authors, p.summary, JSON.stringify(p.blocks), p.citation, JSON.stringify(p.tags), p.image_key, p.feature ? JSON.stringify(p.feature) : null, p.feature_visible, JSON.stringify(p.files), JSON.stringify(p.links), p.featured, p.display_status, p.is_sample, p.publish_state];
export async function createPublication(db: D1Database, p: PublicationInput) {
  const next = (await db.prepare('SELECT COALESCE(MAX(sort_order),0)+10 AS n FROM publications').first<{ n: number }>())!.n;
  const r = await db.prepare(`INSERT INTO publications (sort_order,legacy_id,${COLS}) VALUES (?,'new-'||lower(hex(randomblob(6))),${COLS.split(',').map(() => '?').join(',')}) RETURNING id`).bind(next, ...vals(p)).first<{ id: number }>();
  return { id: r!.id, slug: p.slug };
}
export async function updatePublication(db: D1Database, id: number, p: PublicationInput) {
  return (await db.prepare(`UPDATE publications SET ${COLS.split(',').map(x => x + '=?').join(',')},updated_at=datetime('now') WHERE id=?`).bind(...vals(p), id).run()).meta.changes === 1;
}
