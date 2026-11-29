import { notFound } from 'next/navigation';
import { getEnv } from '@/lib/auth';
import { CaseForm, type CaseData } from '@/components/admin/CaseForm';
import { parseJson } from '@/lib/format';
export const dynamic = 'force-dynamic';
export default async function CasePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, { DB } = await getEnv();
  const pillars = (await DB.prepare('SELECT DISTINCT pillar FROM case_studies').all<{ pillar: string }>()).results.map(r => r.pillar);
  let initial: CaseData = { slug: '', title: '', pillar: '', client: '', period: '', context: '', approach: [''], outcome: '', tags: [], image_key: null, caption: '', feature: null, feature_visible: false, files: [], links: [], blocks: [], display_status: null, is_sample: false, publish_state: 'draft' };
  if (id !== 'new') {
    const n = Number(id); if (!Number.isInteger(n) || n < 1) notFound();
    const c = await DB.prepare('SELECT * FROM case_studies WHERE id=?').bind(n).first<Record<string, string | number | null>>(); if (!c) notFound();
    const s = (k: string) => (c[k] as string) ?? '', j = <T,>(k: string, f: T) => parseJson<T>(c[k] as string, f);
    initial = { id: n, slug: s('slug'), title: s('title'), pillar: s('pillar'), client: s('client'), period: s('period'), context: s('context'), approach: j('approach', []), outcome: s('outcome'), tags: j('tags', []), image_key: (c.image_key as string) || null, caption: s('caption'), feature: j('feature', null), feature_visible: !!c.feature_visible, files: j('files', []), links: j('links', []), blocks: j('blocks', []), display_status: c.display_status === 'soon' ? 'soon' : null, is_sample: !!c.is_sample, publish_state: c.publish_state as 'draft' | 'published' };
  }
  return (<main><h1>{initial.id ? 'Edit case study' : 'New case study'}</h1><CaseForm key={initial.id ?? 'new'} initial={initial} pillars={pillars} /></main>);
}
