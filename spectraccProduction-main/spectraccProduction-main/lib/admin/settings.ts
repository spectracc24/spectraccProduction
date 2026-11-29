import { str, url, email, oneOf, HttpError } from '../validate';
import { BRAND_KEYS } from '@/components/sprite';

type O = Record<string, unknown>;
const bad = (f: string, m: string): never => { throw new HttpError(400, m, f); };
export const PAGES = ['team', 'case-studies', 'projects', 'publications', 'courses'] as const;   // Interactive Map is intentionally not manageable here
export const STATUSES = ['live', 'soon', 'hidden'] as const;
export const PLATFORMS = [...BRAND_KEYS, 'other'];

export function parseSite(b: O) {
  const phone = str(b, 'phone', { max: 40 }); if (phone && !/^[0-9+()\-.\s]{5,40}$/.test(phone)) bad('phone', 'Use digits, spaces and + ( ) - . only.');
  return {
    'contact.email': email(b, 'email') ?? '', 'contact.phone': phone ?? '', 'contact.address': str(b, 'address', { max: 300 }) ?? '', 'contact.website': url(b, 'website') ?? '',
    region: str(b, 'region', { max: 120 }) ?? '', 'meta.title': str(b, 'meta_title', { max: 70 }) ?? '', 'meta.description': str(b, 'meta_description', { max: 300 }) ?? ''
  };
}
export function parseSocial(b: O) {
  const v = b.links; if (!Array.isArray(v) || v.length > 20) return bad('links', 'Expected a list of at most 20 links.');
  return v.map((raw, i) => {
    if (!raw || typeof raw !== 'object') return bad('links', 'Invalid link.'); const o = raw as O;
    const platform = oneOf(o, 'platform', PLATFORMS as readonly string[]);
    return { platform, label: str(o, 'label', { max: 60, required: true })!, handle: str(o, 'handle', { max: 80 }), url: url(o, 'url'), description: str(o, 'description', { max: 200 }), cta: str(o, 'cta', { max: 40 }), featured: o.featured === true ? 1 : 0, sort_order: (i + 1) * 10 };
  });
}
export function parsePages(b: O) {
  const s = b.status; if (!s || typeof s !== 'object' || Array.isArray(s)) return bad('status', 'Expected page statuses.');
  const out: [string, string][] = [];
  for (const [k, v] of Object.entries(s as O)) {
    if (!(PAGES as readonly string[]).includes(k)) return bad('status', `Unknown page: ${k}.`);
    if (typeof v !== 'string' || !(STATUSES as readonly string[]).includes(v)) return bad('status', 'Status must be live, soon or hidden.');
    out.push([k, v]);
  }
  if (!out.length) bad('status', 'Nothing to update.'); return out;
}

const LISTS = ['projects', 'cases', 'publications'] as const;
export const DISPLAY_MODULES = [...LISTS, 'team'] as const;
const intIn = (v: unknown, lo: number, hi: number, f: string) => (typeof v === 'number' && Number.isInteger(v) && v >= lo && v <= hi ? v : bad(f, `Must be a whole number from ${lo} to ${hi}.`));
const boolean = (v: unknown, f: string) => (typeof v === 'boolean' ? v : bad(f, 'Must be on or off.'));
/** Only the options an editor should touch. Anything else (media ratio, image fit, which blocks show...) stays as migrated and cannot be set from here. */
export function parseDisplay(b: O) {
  const module = oneOf(b, 'module', DISPLAY_MODULES), c = b.config; if (!c || typeof c !== 'object' || Array.isArray(c)) return bad('config', 'Expected settings.');
  const out: O = {};
  for (const [k, v] of Object.entries(c as O)) {
    if ((LISTS as readonly string[]).includes(module)) {
      if (k === 'layout') out[k] = oneOf({ layout: v }, 'layout', ['grid', 'list', 'featured', 'compact', 'story'] as const);
      else if (k === 'columns') out[k] = intIn(v, 1, 4, k); else if (k === 'filters' || k === 'search') out[k] = boolean(v, k);
      else if (k === 'sort') out[k] = oneOf({ sort: v }, 'sort', ['manual', 'date-desc', 'date-asc', 'title'] as const);
      else if (k === 'pageSize') out[k] = intIn(v, 0, 50, k); else if (k === 'summaryLines') out[k] = intIn(v, 0, 8, k);
      else if (k === 'sampleNote') out[k] = str({ sampleNote: v }, 'sampleNote', { max: 300 }) ?? ''; else bad('config', `Unknown option: ${k}.`);
    } else {
      if (k === 'columns') out[k] = intIn(v, 1, 6, k); else if (k === 'bioLines') out[k] = intIn(v, 0, 8, k);
      else if (k === 'showNetwork' || k === 'showFilters') out[k] = boolean(v, k); else if (k === 'photoRatio') out[k] = oneOf({ photoRatio: v }, 'photoRatio', ['1/1', '4/5', '3/4'] as const); else bad('config', `Unknown option: ${k}.`);
    }
  }
  if (!Object.keys(out).length) bad('config', 'Nothing to update.'); return { module, patch: out };
}
