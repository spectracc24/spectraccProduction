import { notFound } from 'next/navigation';
import { getEnv } from '@/lib/auth';
import { ProjectForm, type ProjectData } from '@/components/admin/ProjectForm';
import { parseJson } from '@/lib/format';
export const dynamic = 'force-dynamic';
export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, { DB } = await getEnv();
  const pillars = (await DB.prepare('SELECT DISTINCT pillar FROM projects').all<{ pillar: string }>()).results.map(r => r.pillar);
  let initial: ProjectData = { slug: '', title: '', pillar: '', area: '', client: '', location: '', year: '', summary: '', deliverables: [], tags: [], image_key: null, caption: '', feature: null, feature_visible: false, files: [], links: [], blocks: [], display_status: null, is_sample: false, publish_state: 'draft' };
  if (id !== 'new') {
    const n = Number(id); if (!Number.isInteger(n) || n < 1) notFound();
    const p = await DB.prepare('SELECT * FROM projects WHERE id=?').bind(n).first<Record<string, string | number | null>>(); if (!p) notFound();
    const s = (k: string) => (p[k] as string) ?? '', j = <T,>(k: string, f: T) => parseJson<T>(p[k] as string, f);
    initial = { id: n, slug: s('slug'), title: s('title'), pillar: s('pillar'), area: s('area'), client: s('client'), location: s('location'), year: s('year'), summary: s('summary'), deliverables: j('deliverables', []), tags: j('tags', []), image_key: (p.image_key as string) || null, caption: s('caption'), feature: j('feature', null), feature_visible: !!p.feature_visible, files: j('files', []), links: j('links', []), blocks: j('blocks', []), display_status: p.display_status === 'soon' ? 'soon' : null, is_sample: !!p.is_sample, publish_state: p.publish_state as 'draft' | 'published' };
  }
  return (<main><h1>{initial.id ? 'Edit project' : 'New project'}</h1><ProjectForm key={initial.id ?? 'new'} initial={initial} pillars={pillars} /></main>);
}
