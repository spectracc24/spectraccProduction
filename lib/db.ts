import { cache } from 'react';
import { getCloudflareContext } from '@opennextjs/cloudflare';
import { parseJson, mediaUrl, fmtDate } from './format';
import type { Item, ListConfig, FileItem, LinkItem, Feature, Block, Member, Discipline, TeamConfig } from './types';
import { LIST_DEFAULTS, TEAM_DEFAULTS } from './types';

export async function db(): Promise<D1Database> {
  const { env } = await getCloudflareContext({ async: true });
  return env.DB;
}

// Every public query filters publish_state='published'. Drafts are never selectable from here.
export const SITE_DEFAULTS = { title: 'Spectra Citra Cendekia', description: 'Spectra Citra Cendekia helps growing environmental initiatives make better-informed decisions through geospatial services, practical research, and hands-on capacity building.' };
export type PageStatus = 'live' | 'soon' | 'hidden';
export const getSite = cache(async function getSite() {
  const d = await db();
  const [pages, links, settings] = await d.batch([
    d.prepare('SELECT page,status FROM page_status'),
    d.prepare('SELECT platform,label,handle,url,description,cta,featured FROM social_links ORDER BY sort_order'),
    d.prepare('SELECT key,value FROM site_settings')
  ]);
  const status: Record<string, PageStatus> = {};
  for (const r of pages.results as { page: string; status: PageStatus }[]) status[r.page] = r.status;
  const cfg: Record<string, string> = {};
  for (const r of settings.results as { key: string; value: string }[]) cfg[r.key] = r.value;
  return { status, links: links.results as Record<string, string | number>[], settings: cfg };
});

export async function getListConfig(module: 'projects' | 'cases' | 'publications'): Promise<ListConfig> {
  const d = await db();
  const r = await d.prepare('SELECT config FROM display_settings WHERE module=?').bind(module).first<{ config: string }>();
  return { ...LIST_DEFAULTS, ...parseJson<Partial<ListConfig>>(r?.config, {}) } as ListConfig;
}

const low = (a: (string | null | undefined)[]) => a.filter(Boolean).join(' ').toLowerCase();
const fileOut = (f: FileItem): FileItem => ({ ...f, url: f.key ? (mediaUrl(f.key) ?? f.url) : f.url });

/* ---------- Team ---------- */
type MemberRow = { id: number; slug: string; grp: 'management' | 'expert'; name: string; role: string | null; photo_key: string | null; bio: string | null; education: string; experience: string; tags: string; email: string | null; linkedin: string | null; website: string | null; orcid: string | null; scholar: string | null; researchgate: string | null };
export async function getTeam() {
  const d = await db();
  const [m, md, ds, cfg] = await d.batch([
    d.prepare("SELECT * FROM team_members WHERE publish_state='published' ORDER BY sort_order"),
    d.prepare("SELECT md.member_id, d.name FROM member_disciplines md JOIN disciplines d ON d.id=md.discipline_id JOIN team_members m ON m.id=md.member_id WHERE m.publish_state='published' ORDER BY d.sort_order"),
    d.prepare('SELECT name,description FROM disciplines ORDER BY sort_order'),
    d.prepare("SELECT config FROM display_settings WHERE module='team'")
  ]);
  const byMember = new Map<number, string[]>();
  for (const r of md.results as { member_id: number; name: string }[]) byMember.set(r.member_id, [...(byMember.get(r.member_id) ?? []), r.name]);
  const conv = (r: MemberRow): Member => ({ slug: r.slug, name: r.name, role: r.role, photo: mediaUrl(r.photo_key), bio: r.bio, education: parseJson<string[]>(r.education, []), experience: parseJson<string[]>(r.experience, []), tags: parseJson<string[]>(r.tags, []), fields: byMember.get(r.id) ?? [], email: r.email, linkedin: r.linkedin, website: r.website, orcid: r.orcid, scholar: r.scholar, researchgate: r.researchgate });
  const rows = m.results as MemberRow[];
  return {
    management: rows.filter(r => r.grp === 'management').map(conv),
    experts: rows.filter(r => r.grp === 'expert').map(conv),
    disciplines: ds.results as Discipline[],
    cfg: { ...TEAM_DEFAULTS, ...parseJson<Partial<TeamConfig>>((cfg.results[0] as { config: string } | undefined)?.config, {}) } as TeamConfig
  };
}

/* ---------- Projects ---------- */
type ProjectRow = { legacy_id: string; slug: string; title: string; pillar: string; area: string | null; client: string | null; location: string | null; year: string | null; summary: string | null; deliverables: string; tags: string; image_key: string | null; caption: string | null; feature: string | null; feature_visible: number; files: string; links: string; blocks: string; display_status: string | null; is_sample: number };
function projectItem(p: ProjectRow): Item {
  const tags = parseJson<string[]>(p.tags, []), del = parseJson<string[]>(p.deliverables, []);
  return {
    id: 'proj-' + p.legacy_id, href: '/projects/' + p.slug, kicker: p.pillar, title: p.title, meta: [p.area].filter(Boolean) as string[],
    summary: p.summary, tags, image: mediaUrl(p.image_key), caption: p.caption,
    feature: p.feature_visible ? parseJson<Feature | null>(p.feature, null) : null,
    files: parseJson<FileItem[]>(p.files, []).map(fileOut), links: parseJson<LinkItem[]>(p.links, []),
    soon: p.display_status === 'soon', sample: !!p.is_sample, filterKey: p.pillar, sortDate: p.year ?? '',
    searchText: low([p.title, p.area, p.pillar, p.client, p.location, p.summary, del.join(' '), tags.join(' ')])
  };
}
export async function listProjects(): Promise<Item[]> {
  const d = await db();
  const r = await d.prepare("SELECT * FROM projects WHERE publish_state='published' ORDER BY sort_order").all<ProjectRow>();
  return r.results.map(projectItem);
}
export async function getProject(slug: string) {
  const d = await db();
  const p = await d.prepare("SELECT * FROM projects WHERE slug=? AND publish_state='published' AND display_status IS NOT 'soon'").bind(slug).first<ProjectRow>();
  if (!p) return null;
  return { item: projectItem(p), row: p, deliverables: parseJson<string[]>(p.deliverables, []), blocks: parseJson<Block[]>(p.blocks, []) };
}

/* ---------- Case studies ---------- */
type CaseRow = { legacy_id: string; slug: string; title: string; pillar: string; client: string | null; period: string | null; context: string; approach: string; outcome: string; tags: string; image_key: string | null; caption: string | null; feature: string | null; feature_visible: number; files: string; links: string; blocks: string; display_status: string | null; is_sample: number };
function caseItem(c: CaseRow): Item {
  const tags = parseJson<string[]>(c.tags, []), approach = parseJson<string[]>(c.approach, []);
  return {
    id: 'case-' + c.legacy_id, href: '/case-studies/' + c.slug, kicker: c.pillar, title: c.title, meta: [c.client, c.period].filter(Boolean) as string[],
    summary: c.context, tags, image: mediaUrl(c.image_key), caption: c.caption,
    feature: c.feature_visible ? parseJson<Feature | null>(c.feature, null) : null,
    files: parseJson<FileItem[]>(c.files, []).map(fileOut), links: parseJson<LinkItem[]>(c.links, []),
    soon: c.display_status === 'soon', sample: !!c.is_sample, filterKey: c.pillar, sortDate: c.period ?? '',
    story: { context: c.context, approach, outcome: c.outcome },
    searchText: low([c.title, c.pillar, c.client, c.context, tags.join(' ')])
  };
}
export async function listCases(): Promise<Item[]> {
  const d = await db();
  const r = await d.prepare("SELECT * FROM case_studies WHERE publish_state='published' ORDER BY sort_order").all<CaseRow>();
  return r.results.map(caseItem);
}
export async function getCase(slug: string) {
  const d = await db();
  const c = await d.prepare("SELECT * FROM case_studies WHERE slug=? AND publish_state='published' AND display_status IS NOT 'soon'").bind(slug).first<CaseRow>();
  if (!c) return null;
  return { item: caseItem(c), row: c, blocks: parseJson<Block[]>(c.blocks, []) };
}

/* ---------- Publications ---------- */
type PubRow = { legacy_id: string; slug: string; title: string; type: string; date: string | null; authors: string | null; summary: string | null; blocks: string; citation: string | null; tags: string; image_key: string | null; feature: string | null; feature_visible: number; files: string; links: string; featured: number; display_status: string | null; is_sample: number };
function pubItem(p: PubRow): Item {
  const tags = parseJson<string[]>(p.tags, []);
  return {
    id: 'pub-' + p.legacy_id, href: '/publications/' + p.slug, kicker: p.type, title: p.title,
    meta: [fmtDate(p.date), p.authors].filter(Boolean) as string[], summary: p.summary, tags, image: mediaUrl(p.image_key),
    feature: p.feature_visible ? parseJson<Feature | null>(p.feature, null) : null,
    files: parseJson<FileItem[]>(p.files, []).map(fileOut), links: parseJson<LinkItem[]>(p.links, []),
    soon: p.display_status === 'soon', sample: !!p.is_sample, featured: !!p.featured, filterKey: p.type, sortDate: p.date ?? '',
    searchText: low([p.title, p.type, p.authors, p.summary, tags.join(' ')])
  };
}
export async function listPublications(): Promise<Item[]> {
  const d = await db();
  const r = await d.prepare("SELECT * FROM publications WHERE publish_state='published' ORDER BY sort_order").all<PubRow>();
  return r.results.map(pubItem);
}
export async function getPublication(slug: string) {
  const d = await db();
  const p = await d.prepare("SELECT * FROM publications WHERE slug=? AND publish_state='published' AND display_status IS NOT 'soon'").bind(slug).first<PubRow>();
  if (!p) return null;
  return { item: pubItem(p), row: p, blocks: parseJson<Block[]>(p.blocks, []) };
}

/* ---------- Courses ---------- */
export type CourseRow = { id: number; rating_count?: number; rating_avg?: number | null; slug: string; title: string; category: string; access_type: 'free' | 'paid'; format: string | null; level: string | null; duration: string | null; summary: string | null; description: string | null; learning_outcomes: string; audience: string | null; provider: string | null; price: string | null; visitors_manual: number; buyers_manual: number; access_url: string | null; image_key: string | null };
export type Course = Omit<CourseRow, 'learning_outcomes' | 'image_key'> & { learning_outcomes: string[]; image: string | null };
const course = (c: CourseRow): Course => ({ ...c, learning_outcomes: parseJson<string[]>(c.learning_outcomes, []), image: mediaUrl(c.image_key) });
export async function listCourses(): Promise<Course[]> {
  const d = await db();
  const r = await d.prepare("SELECT c.*, COALESCE(v.n,0) AS rating_count, v.avg AS rating_avg FROM courses c LEFT JOIN (SELECT course_id, COUNT(*) AS n, AVG(rating) AS avg FROM course_reviews WHERE status='published' GROUP BY course_id) v ON v.course_id=c.id WHERE c.publish_state='published' ORDER BY c.sort_order").all<CourseRow>();
  return r.results.map(course);
}
export async function getCourse(slug: string): Promise<Course | null> {
  const d = await db();
  const c = await d.prepare("SELECT * FROM courses WHERE slug=? AND publish_state='published'").bind(slug).first<CourseRow>();
  return c ? course(c) : null;
}

/* ---------- Course reviews (ratings + comments) ---------- */
export type ReviewSummary = { count: number; avg: number; dist: [number, number, number, number, number] }; // dist[0] = number of 1-star ... dist[4] = 5-star
export type PublicReview = { id: number; name: string; rating: number; comment: string | null; created_at: string; updated_at: string };
export type OwnReview = { rating: number; comment: string | null; name: string; status: 'published' | 'hidden' };
const REVIEW_LIST_LIMIT = 50;
export async function getCourseReviews(courseId: number, reviewerId?: number) {
  const d = await db();
  const [dist, list, own] = await d.batch([
    d.prepare("SELECT rating, COUNT(*) AS n FROM course_reviews WHERE course_id=? AND status='published' GROUP BY rating").bind(courseId),
    d.prepare("SELECT id, display_name AS name, rating, comment, created_at, updated_at FROM course_reviews WHERE course_id=? AND status='published' ORDER BY created_at DESC, id DESC LIMIT ?").bind(courseId, REVIEW_LIST_LIMIT),
    d.prepare('SELECT rating, comment, display_name AS name, status FROM course_reviews WHERE course_id=? AND reviewer_id=?').bind(courseId, reviewerId ?? 0)
  ]);
  const buckets: [number, number, number, number, number] = [0, 0, 0, 0, 0];
  for (const r of dist.results as { rating: number; n: number }[]) if (r.rating >= 1 && r.rating <= 5) buckets[r.rating - 1] = r.n;
  const count = buckets.reduce((a, b) => a + b, 0), avg = count ? buckets.reduce((a, n, i) => a + n * (i + 1), 0) / count : 0;
  return { summary: { count, avg, dist: buckets } as ReviewSummary, reviews: list.results as PublicReview[], own: (own.results[0] as OwnReview | undefined) ?? null };
}

export { fmtDate };
