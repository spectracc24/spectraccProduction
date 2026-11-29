import { str, strList, HttpError } from '../validate';
import { parseCommon, resolveSlug } from './showcase';

export async function parseCase(b: Record<string, unknown>, db: D1Database, id?: number) {
  const title = str(b, 'title', { max: 200, required: true })!;
  const approach = strList(b, 'approach', { maxItems: 20, maxLen: 500 });
  if (!approach.length) throw new HttpError(400, 'Add at least one step.', 'approach');
  return {
    slug: await resolveSlug(db, 'case_studies', b, title, id), title, pillar: str(b, 'pillar', { max: 60, required: true })!, client: str(b, 'client', { max: 160 }), period: str(b, 'period', { max: 60 }),
    context: str(b, 'context', { max: 3000, required: true })!, approach, outcome: str(b, 'outcome', { max: 3000, required: true })!,
    ...(await parseCommon(b, db, ['lc', 'carbon', 'grid', 'compare'] as const))
  };
}
export type CaseInput = Awaited<ReturnType<typeof parseCase>>;
const COLS = 'slug,title,pillar,client,period,context,approach,outcome,tags,image_key,caption,feature,feature_visible,files,links,blocks,display_status,is_sample,publish_state';
const vals = (c: CaseInput) => [c.slug, c.title, c.pillar, c.client, c.period, c.context, JSON.stringify(c.approach), c.outcome, JSON.stringify(c.tags), c.image_key, c.caption, c.feature ? JSON.stringify(c.feature) : null, c.feature_visible, JSON.stringify(c.files), JSON.stringify(c.links), JSON.stringify(c.blocks), c.display_status, c.is_sample, c.publish_state];
export async function createCase(db: D1Database, c: CaseInput) {
  const next = (await db.prepare('SELECT COALESCE(MAX(sort_order),0)+10 AS n FROM case_studies').first<{ n: number }>())!.n;
  const r = await db.prepare(`INSERT INTO case_studies (sort_order,legacy_id,${COLS}) VALUES (?,'new-'||lower(hex(randomblob(6))),${COLS.split(',').map(() => '?').join(',')}) RETURNING id`).bind(next, ...vals(c)).first<{ id: number }>();
  return { id: r!.id, slug: c.slug };
}
export async function updateCase(db: D1Database, id: number, c: CaseInput) {
  return (await db.prepare(`UPDATE case_studies SET ${COLS.split(',').map(x => x + '=?').join(',')},updated_at=datetime('now') WHERE id=?`).bind(...vals(c), id).run()).meta.changes === 1;
}
