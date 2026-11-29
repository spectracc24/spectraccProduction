import { str, strList } from '../validate';
import { parseCommon, resolveSlug } from './showcase';

export async function parseProject(b: Record<string, unknown>, db: D1Database, id?: number) {
  const title = str(b, 'title', { max: 200, required: true })!;
  return {
    slug: await resolveSlug(db, 'projects', b, title.replace(/\(.*\)/, '') || title, id), title, pillar: str(b, 'pillar', { max: 60, required: true })!,
    area: str(b, 'area', { max: 120 }), client: str(b, 'client', { max: 160 }), location: str(b, 'location', { max: 160 }), year: str(b, 'year', { max: 20 }),
    summary: str(b, 'summary', { max: 1000 }), deliverables: strList(b, 'deliverables', { maxItems: 30, maxLen: 200 }), ...(await parseCommon(b, db, ['lc', 'carbon', 'grid'] as const))
  };
}
export type ProjectInput = Awaited<ReturnType<typeof parseProject>>;
const COLS = 'slug,title,pillar,area,client,location,year,summary,deliverables,tags,image_key,caption,feature,feature_visible,files,links,blocks,display_status,is_sample,publish_state';
const vals = (p: ProjectInput) => [p.slug, p.title, p.pillar, p.area, p.client, p.location, p.year, p.summary, JSON.stringify(p.deliverables), JSON.stringify(p.tags), p.image_key, p.caption, p.feature ? JSON.stringify(p.feature) : null, p.feature_visible, JSON.stringify(p.files), JSON.stringify(p.links), JSON.stringify(p.blocks), p.display_status, p.is_sample, p.publish_state];
export async function createProject(db: D1Database, p: ProjectInput) {
  const next = (await db.prepare('SELECT COALESCE(MAX(sort_order),0)+10 AS n FROM projects').first<{ n: number }>())!.n;
  // legacy_id is only for old #hash links; new items get their own unique value
  const r = await db.prepare(`INSERT INTO projects (sort_order,legacy_id,${COLS}) VALUES (?,'new-'||lower(hex(randomblob(6))),${COLS.split(',').map(() => '?').join(',')}) RETURNING id`).bind(next, ...vals(p)).first<{ id: number }>();
  return { id: r!.id, slug: p.slug };
}
export async function updateProject(db: D1Database, id: number, p: ProjectInput) {
  return (await db.prepare(`UPDATE projects SET ${COLS.split(',').map(x => x + '=?').join(',')},updated_at=datetime('now') WHERE id=?`).bind(...vals(p), id).run()).meta.changes === 1;
}
