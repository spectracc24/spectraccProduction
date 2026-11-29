// Server-side validation for everything the admin submits. Never trust the browser: these checks are the real ones.
export class HttpError extends Error { constructor(public status: number, message: string, public field?: string) { super(message); } }
const bad = (field: string, msg: string): never => { throw new HttpError(400, msg, field); };
type O = Record<string, unknown>;
export const obj = (v: unknown): O => (v && typeof v === 'object' && !Array.isArray(v) ? v as O : bad('body', 'Expected a JSON object.'));

export function str(b: O, f: string, o: { max: number; required?: boolean } = { max: 200 }): string | null {
  const v = b[f];
  if (v === undefined || v === null || v === '') { if (o.required) bad(f, 'This field is required.'); return null; }
  if (typeof v !== 'string') return bad(f, 'Must be text.');
  const t = v.replace(/\r\n/g, '\n').trim();
  if (!t) { if (o.required) bad(f, 'This field is required.'); return null; }
  if (t.length > o.max) bad(f, `Too long (max ${o.max} characters).`);
  return t;
}
export function strList(b: O, f: string, o: { maxItems: number; maxLen: number }): string[] {
  const v = b[f]; if (v === undefined || v === null) return [];
  if (!Array.isArray(v)) return bad(f, 'Must be a list.');
  if (v.length > o.maxItems) bad(f, `Too many items (max ${o.maxItems}).`);
  return v.map(x => { if (typeof x !== 'string') return bad(f, 'Items must be text.'); return x.trim(); }).filter(Boolean).map(x => x.length > o.maxLen ? bad(f, `An item is too long (max ${o.maxLen}).`) : x);
}
/** Only http(s) links are accepted, so a stored value can never be a javascript: or data: URL. */
export function url(b: O, f: string): string | null {
  const v = str(b, f, { max: 500 }); if (!v) return null;
  try { const u = new URL(v); if (u.protocol !== 'https:' && u.protocol !== 'http:') return bad(f, 'Must start with http:// or https://.'); return u.toString(); } catch { return bad(f, 'Not a valid link.'); }
}
export function email(b: O, f: string): string | null {
  const v = str(b, f, { max: 254 }); if (!v) return null;
  return /^[^@\s<>"']+@[^@\s<>"']+\.[^@\s<>"']+$/.test(v) ? v : bad(f, 'Not a valid email address.');
}
export function oneOf<T extends string>(b: O, f: string, allowed: readonly T[]): T {
  const v = b[f]; return typeof v === 'string' && (allowed as readonly string[]).includes(v) ? v as T : bad(f, `Must be one of: ${allowed.join(', ')}.`);
}
export function intList(b: O, f: string, max = 50): number[] {
  const v = b[f]; if (v === undefined || v === null) return [];
  if (!Array.isArray(v) || v.length > max || !v.every(x => Number.isInteger(x) && x > 0)) return bad(f, 'Must be a list of ids.');
  return Array.from(new Set(v as number[]));
}
export const idParam = (s: string): number => { const n = Number(s); return Number.isInteger(n) && n > 0 ? n : (() => { throw new HttpError(404, 'Not found.'); })(); };
export function slugify(s: string): string {
  return s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'item';
}
