import { notFound } from 'next/navigation';
import { getEnv } from '@/lib/auth';
import { PublicationForm, type PubData } from '@/components/admin/PublicationForm';
import { parseJson } from '@/lib/format';
export const dynamic = 'force-dynamic';
export default async function PublicationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, { DB } = await getEnv();
  const types = (await DB.prepare('SELECT DISTINCT type FROM publications').all<{ type: string }>()).results.map(r => r.type);
  let initial: PubData = { slug: '', title: '', type: '', date: '', authors: '', summary: '', citation: '', tags: [], image_key: null, feature: null, feature_visible: false, files: [], links: [], blocks: [], featured: false, display_status: null, is_sample: false, publish_state: 'draft' };
  if (id !== 'new') {
    const n = Number(id); if (!Number.isInteger(n) || n < 1) notFound();
    const p = await DB.prepare('SELECT * FROM publications WHERE id=?').bind(n).first<Record<string, string | number | null>>(); if (!p) notFound();
    const s = (k: string) => (p[k] as string) ?? '', j = <T,>(k: string, f: T) => parseJson<T>(p[k] as string, f);
    initial = { id: n, slug: s('slug'), title: s('title'), type: s('type'), date: s('date'), authors: s('authors'), summary: s('summary'), citation: s('citation'), tags: j('tags', []), image_key: (p.image_key as string) || null, feature: j('feature', null), feature_visible: !!p.feature_visible, files: j('files', []), links: j('links', []), blocks: j('blocks', []), featured: !!p.featured, display_status: p.display_status === 'soon' ? 'soon' : null, is_sample: !!p.is_sample, publish_state: p.publish_state as 'draft' | 'published' };
  }
  return (<main><h1>{initial.id ? 'Edit publication' : 'New publication'}</h1><PublicationForm key={initial.id ?? 'new'} initial={initial} types={types} /></main>);
}
