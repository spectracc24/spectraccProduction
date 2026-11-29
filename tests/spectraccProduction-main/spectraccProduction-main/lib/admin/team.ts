import { str, strList, url, email, oneOf, intList, slugify, HttpError } from '../validate';

export const MEDIA_KEY = /^https?:\/\/[^\s]{1,1980}$/i;
const mediaUrl = (b: Record<string, unknown>, f: string) => { const v = str(b, f, { max: 2000 }); if (!v || !/^https?:\/\//i.test(v)) return null; try { const u = new URL(v); if (u.protocol !== 'https:' && u.protocol !== 'http:') throw new Error(); return u.toString(); } catch { throw new HttpError(400, 'Enter a valid http(s) media URL.', f); } };
export type MemberInput = Awaited<ReturnType<typeof parseMember>>;

export async function parseMember(b: Record<string, unknown>, db: D1Database) {
  const grp = oneOf(b, 'grp', ['management', 'expert'] as const);
  const photo = mediaUrl(b, 'photo_key');
  const disciplineIds = intList(b, 'discipline_ids', 20);
  if (disciplineIds.length) {
    const r = await db.prepare(`SELECT COUNT(*) AS n FROM disciplines WHERE id IN (${disciplineIds.map(() => '?').join(',')})`).bind(...disciplineIds).first<{ n: number }>();
    if (r?.n !== disciplineIds.length) throw new HttpError(400, 'Unknown discipline.', 'discipline_ids');
  }
  return {
    grp, name: str(b, 'name', { max: 120, required: true })!, role: str(b, 'role', { max: 160 }), bio: str(b, 'bio', { max: 4000 }), photo_key: photo,
    education: strList(b, 'education', { maxItems: 30, maxLen: 300 }), experience: strList(b, 'experience', { maxItems: 30, maxLen: 300 }), tags: strList(b, 'tags', { maxItems: 20, maxLen: 40 }),
    email: email(b, 'email'), linkedin: url(b, 'linkedin'), website: url(b, 'website'), orcid: url(b, 'orcid'), scholar: url(b, 'scholar'), researchgate: url(b, 'researchgate'),
    publish_state: oneOf(b, 'publish_state', ['draft', 'published'] as const), disciplineIds
  };
}

export async function uniqueSlug(db: D1Database, table: string, base: string, exceptId?: number): Promise<string> {
  const s = slugify(base);
  const rows = await db.prepare(`SELECT slug FROM ${table} WHERE (slug=? OR slug LIKE ?) AND id<>?`).bind(s, s + '-%', exceptId ?? -1).all<{ slug: string }>();
  const taken = new Set(rows.results.map(r => r.slug)); if (!taken.has(s)) return s;
  for (let i = 2; ; i++) if (!taken.has(`${s}-${i}`)) return `${s}-${i}`;
}

const COLS = 'grp,name,role,photo_key,bio,education,experience,tags,email,linkedin,website,orcid,scholar,researchgate,publish_state';
const vals = (m: MemberInput) => [m.grp, m.name, m.role, m.photo_key, m.bio, JSON.stringify(m.education), JSON.stringify(m.experience), JSON.stringify(m.tags), m.email, m.linkedin, m.website, m.orcid, m.scholar, m.researchgate, m.publish_state];
const link = (db: D1Database, slug: string, ids: number[]) => ids.length
  ? [db.prepare(`INSERT INTO member_disciplines (member_id,discipline_id) SELECT m.id,d.id FROM team_members m,disciplines d WHERE m.slug=? AND d.id IN (${ids.map(() => '?').join(',')})`).bind(slug, ...ids)] : [];

export async function createMember(db: D1Database, m: MemberInput): Promise<{ id: number; slug: string }> {
  const slug = await uniqueSlug(db, 'team_members', m.name.split(',')[0]);
  const next = (await db.prepare('SELECT COALESCE(MAX(sort_order),0)+10 AS n FROM team_members WHERE grp=?').bind(m.grp).first<{ n: number }>())!.n;
  await db.batch([db.prepare(`INSERT INTO team_members (slug,sort_order,${COLS}) VALUES (?,?,${COLS.split(',').map(() => '?').join(',')})`).bind(slug, next, ...vals(m)), ...link(db, slug, m.disciplineIds)]);
  const row = await db.prepare('SELECT id FROM team_members WHERE slug=?').bind(slug).first<{ id: number }>();
  return { id: row!.id, slug };
}
export async function updateMember(db: D1Database, id: number, m: MemberInput): Promise<boolean> {
  const cur = await db.prepare('SELECT slug FROM team_members WHERE id=?').bind(id).first<{ slug: string }>(); if (!cur) return false;
  await db.batch([
    db.prepare(`UPDATE team_members SET ${COLS.split(',').map(c => c + '=?').join(',')},is_placeholder=0,updated_at=datetime('now') WHERE id=?`).bind(...vals(m), id),
    db.prepare('DELETE FROM member_disciplines WHERE member_id=?').bind(id), ...link(db, cur.slug, m.disciplineIds)
  ]);
  return true;
}
