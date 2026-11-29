import { str, strList, url, oneOf, HttpError } from '../validate';
import { uniqueSlug } from './team';

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const counter = (b: Record<string, unknown>, f: string): number => {
  const v = b[f]; if (v === undefined || v === null || v === '') return 0;
  const n = typeof v === 'string' && /^\d+$/.test(v) ? Number(v) : v;
  if (typeof n !== 'number' || !Number.isInteger(n) || n < 0 || n > 10_000_000) throw new HttpError(400, 'Must be a whole number from 0 to 10,000,000.', f);
  return n;
};
export async function parseCourse(b: Record<string, unknown>, db: D1Database, id?: number) {
  const rawPhoto = str(b, 'image_key', { max: 2000 });
  const photo = rawPhoto && /^https?:\/\//i.test(rawPhoto) ? rawPhoto : null;
  if (photo) { try { const u = new URL(photo); if (!['http:', 'https:'].includes(u.protocol)) throw new Error(); } catch { throw new HttpError(400, 'Enter a valid http(s) image URL.', 'image_key'); } }
  const title = str(b, 'title', { max: 160, required: true })!;
  let slug = str(b, 'slug', { max: 80 });
  if (slug) {
    if (!SLUG.test(slug)) throw new HttpError(400, 'Use lowercase letters, numbers and single hyphens only.', 'slug');
    if (await db.prepare('SELECT 1 FROM courses WHERE slug=? AND id<>?').bind(slug, id ?? -1).first()) throw new HttpError(409, 'This web address is already used by another course.', 'slug');
  } else slug = await uniqueSlug(db, 'courses', title, id);
  return {
    slug, title, category: str(b, 'category', { max: 80, required: true })!, access_type: oneOf(b, 'access_type', ['free', 'paid'] as const),
    format: str(b, 'format', { max: 60 }), level: str(b, 'level', { max: 60 }), duration: str(b, 'duration', { max: 60 }), summary: str(b, 'summary', { max: 400 }), description: str(b, 'description', { max: 6000 }),
    learning_outcomes: strList(b, 'learning_outcomes', { maxItems: 20, maxLen: 300 }), audience: str(b, 'audience', { max: 500 }), provider: str(b, 'provider', { max: 120 }), price: str(b, 'price', { max: 60 }),
    visitors_manual: counter(b, 'visitors_manual'), buyers_manual: counter(b, 'buyers_manual'), access_url: url(b, 'access_url'), image_key: photo,
    publish_state: oneOf(b, 'publish_state', ['draft', 'published'] as const)
  };
}
export type CourseInput = Awaited<ReturnType<typeof parseCourse>>;
const COLS = 'slug,title,category,access_type,format,level,duration,summary,description,learning_outcomes,audience,provider,price,visitors_manual,buyers_manual,access_url,image_key,publish_state';
const vals = (c: CourseInput) => [c.slug, c.title, c.category, c.access_type, c.format, c.level, c.duration, c.summary, c.description, JSON.stringify(c.learning_outcomes), c.audience, c.provider, c.price, c.visitors_manual, c.buyers_manual, c.access_url, c.image_key, c.publish_state];
export async function createCourse(db: D1Database, c: CourseInput) {
  const next = (await db.prepare('SELECT COALESCE(MAX(sort_order),0)+10 AS n FROM courses').first<{ n: number }>())!.n;
  const r = await db.prepare(`INSERT INTO courses (sort_order,${COLS}) VALUES (?,${COLS.split(',').map(() => '?').join(',')}) RETURNING id`).bind(next, ...vals(c)).first<{ id: number }>();
  return { id: r!.id, slug: c.slug };
}
export async function updateCourse(db: D1Database, id: number, c: CourseInput) {
  const r = await db.prepare(`UPDATE courses SET ${COLS.split(',').map(x => x + '=?').join(',')},updated_at=datetime('now') WHERE id=?`).bind(...vals(c), id).run();
  return r.meta.changes === 1;
}
