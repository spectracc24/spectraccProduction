// Validation shared by Projects, Case studies and Publications: content blocks, files, links, generated figure, flags, slug.
import { str, strList, url, oneOf, HttpError } from '../validate';
import { uniqueSlug } from './team';

type O = Record<string, unknown>;
const bad = (f: string, m: string): never => { throw new HttpError(400, m, f); };

/** Media values are public http(s) URLs; no upload registry/storage dependency. */
export async function assertMedia(_db: D1Database, values: string[], field: string, _kind: 'image' | 'file') {
  for (const value of values) { if (!/^https?:\/\//i.test(value)) continue; try { const u = new URL(value); if (!['http:', 'https:'].includes(u.protocol)) bad(field, 'Media must be a valid http(s) URL.'); } catch { bad(field, 'Media must be a valid http(s) URL.'); } }
}
const txt = (o: O, f: string, max: number, req = false, field = 'blocks'): string => {
  const v = o[f]; if (v === undefined || v === null || v === '') { if (req) bad(field, `A block is missing its ${f}.`); return ''; }
  if (typeof v !== 'string') return bad(field, `Block ${f} must be text.`);
  const t = v.trim(); if (t.length > max) bad(field, `Block ${f} is too long (max ${max}).`); if (req && !t) bad(field, `A block is missing its ${f}.`); return t;
};
const arr = (v: unknown, max: number, field: string): unknown[] => (Array.isArray(v) && v.length <= max ? v : bad(field, `Expected a list of at most ${max} items.`));
const strs = (v: unknown, max: number, len: number, field: string) => arr(v, max, field).map(x => (typeof x === 'string' && x.length <= len ? x.trim() : bad(field, `Items must be text of at most ${len} characters.`)));

export type Block = { type: string; [k: string]: unknown };
export async function parseBlocks(b: O, db: D1Database, f = 'blocks'): Promise<Block[]> {
  const v = b[f]; if (v === undefined || v === null) return [];
  const out: Block[] = [], keys: string[] = [];
  for (const raw of arr(v, 100, f)) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) bad(f, 'Invalid block.'); const o = raw as O;
    switch (o.type) {
      case 'heading': { const level = o.level === 3 ? 3 : o.level === undefined || o.level === 2 ? 2 : bad(f, 'Heading level must be 2 or 3.'); out.push({ type: 'heading', level, text: txt(o, 'text', 200, true) }); break; }
      case 'paragraph': out.push({ type: 'paragraph', text: txt(o, 'text', 5000, true) }); break;
      case 'list': { const items = strs(o.items, 50, 500, f).filter(Boolean); if (!items.length) bad(f, 'A list needs at least one item.'); out.push({ type: 'list', ordered: o.ordered === true, items }); break; }
      case 'quote': { const q: Block = { type: 'quote', text: txt(o, 'text', 1000, true) }; const c = txt(o, 'cite', 200); if (c) q.cite = c; out.push(q); break; }
      case 'image': { const key = txt(o, 'key', 2000, true); keys.push(key); const im: Block = { type: 'image', key }; const a = txt(o, 'alt', 200), c = txt(o, 'caption', 300); if (a) im.alt = a; if (c) im.caption = c; out.push(im); break; }
      case 'gallery': {
        const images = arr(o.images, 12, f).map(x => { if (!x || typeof x !== 'object') return bad(f, 'Invalid gallery image.'); const g = x as O, key = txt(g, 'key', 2000, true); keys.push(key); const im: { key: string; alt?: string; caption?: string } = { key }; const a = txt(g, 'alt', 200), c = txt(g, 'caption', 300); if (a) im.alt = a; if (c) im.caption = c; return im; });
        if (!images.length) bad(f, 'A gallery needs at least one image.'); out.push({ type: 'gallery', images }); break;
      }
      case 'table': {
        const rows = arr(o.rows, 50, f).map(r => strs(r, 8, 300, f)); if (!rows.length) bad(f, 'A table needs at least one row.');
        const t: Block = { type: 'table', rows }; if (o.head !== undefined && o.head !== null) { const h = strs(o.head, 8, 300, f); if (h.length) t.head = h; } out.push(t); break;
      }
      case 'references': { const items = strs(o.items, 100, 600, f).filter(Boolean); if (!items.length) bad(f, 'References need at least one item.'); out.push({ type: 'references', items }); break; }
      default: bad(f, 'Unknown block type.');
    }
  }
  if (JSON.stringify(out).length > 200_000) bad(f, 'The content is too large.');
  await assertMedia(db, keys, f, 'image'); return out;
}

export type FileEntry = { label: string; key?: string; url?: string; format: string | null; size: string | null };
export async function parseFiles(b: O, db: D1Database, f = 'files'): Promise<FileEntry[]> {
  const out: FileEntry[] = [];
  for (const raw of arr(b[f] ?? [], 20, f)) {
    if (!raw || typeof raw !== 'object') bad(f, 'Invalid file.'); const o = raw as O;
    const e: FileEntry = { label: str(o, 'label', { max: 120, required: true })!, format: str(o, 'format', { max: 20 }), size: str(o, 'size', { max: 20 }) };
    const u = url(o, 'url') || (typeof o.key === 'string' && /^https?:\/\//i.test(o.key) ? url(o, 'key') : null); if (u) e.url = u;
    out.push(e);
  }
  return out;
}
export function parseLinks(b: O, f = 'links'): { label: string; url: string }[] {
  return arr(b[f] ?? [], 10, f).map(raw => {
    if (!raw || typeof raw !== 'object') return bad(f, 'Invalid link.'); const o = raw as O, u = url(o, 'url'); if (!u) return bad(f, 'Each link needs an address.');
    return { label: str(o, 'label', { max: 80 }) || 'Open link', url: u };
  });
}
export function parseFeature(b: O, kinds: readonly string[], f = 'feature'): { kind: string; seed: number; labels?: [string, string] } | null {
  const v = b[f]; if (v === undefined || v === null || v === '') return null;
  if (typeof v !== 'object' || Array.isArray(v)) return bad(f, 'Invalid figure.'); const o = v as O;
  if (typeof o.kind !== 'string' || !kinds.includes(o.kind)) return bad(f, `Figure type must be one of: ${kinds.join(', ')}.`);
  const seed = o.seed === undefined ? 3 : o.seed; if (typeof seed !== 'number' || !Number.isInteger(seed) || seed < 1 || seed > 99) return bad(f, 'Figure seed must be a whole number from 1 to 99.');
  const out: { kind: string; seed: number; labels?: [string, string] } = { kind: o.kind, seed };
  if (o.kind === 'compare' && o.labels !== undefined) { const l = strs(o.labels, 2, 12, f); if (l.length !== 2) bad(f, 'Give two period labels.'); out.labels = [l[0], l[1]]; }
  return out;
}
export const flag = (b: O, f: string): 0 | 1 => (b[f] === true || b[f] === 1 ? 1 : b[f] === undefined || b[f] === false || b[f] === 0 || b[f] === null ? 0 : (bad(f, 'Must be true or false.') as never));

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
export async function resolveSlug(db: D1Database, table: string, b: O, title: string, id?: number): Promise<string> {
  const s = str(b, 'slug', { max: 80 });
  if (!s) return uniqueSlug(db, table, title, id);
  if (!SLUG.test(s)) bad('slug', 'Use lowercase letters, numbers and single hyphens only.');
  if (await db.prepare(`SELECT 1 FROM ${table} WHERE slug=? AND id<>?`).bind(s, id ?? -1).first()) throw new HttpError(409, 'This web address is already used.', 'slug');
  return s;
}
export async function parseImage(b: O, _db: D1Database, f = 'image_key'): Promise<string | null> {
  const k = str(b, f, { max: 2000 }); if (!k) return null;
  if (!/^https?:\/\//i.test(k)) return null; try { const u = new URL(k); if (!['http:', 'https:'].includes(u.protocol)) bad(f, 'Image must be a valid http(s) URL.'); return u.toString(); } catch { return bad(f, 'Image must be a valid http(s) URL.'); }
}
/** Fields every showcase item shares. */
export async function parseCommon(b: O, db: D1Database, kinds: readonly string[]) {
  return {
    image_key: await parseImage(b, db), caption: str(b, 'caption', { max: 300 }), feature: parseFeature(b, kinds), feature_visible: flag(b, 'feature_visible'),
    tags: strList(b, 'tags', { maxItems: 20, maxLen: 40 }), files: await parseFiles(b, db), links: parseLinks(b), blocks: await parseBlocks(b, db),
    display_status: b.display_status === 'soon' ? 'soon' : (b.display_status === null || b.display_status === undefined || b.display_status === '' ? null : bad('display_status', 'Must be "soon" or empty.') as never),
    is_sample: flag(b, 'is_sample'), publish_state: oneOf(b, 'publish_state', ['draft', 'published'] as const)
  };
}
