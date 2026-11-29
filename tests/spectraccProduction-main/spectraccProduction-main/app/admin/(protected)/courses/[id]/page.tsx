import { notFound } from 'next/navigation';
import { getEnv } from '@/lib/auth';
import { CourseForm, type CourseData } from '@/components/admin/CourseForm';
import { parseJson } from '@/lib/format';
export const dynamic = 'force-dynamic';
export default async function CoursePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, { DB } = await getEnv();
  const cats = (await DB.prepare('SELECT DISTINCT category FROM courses ORDER BY category').all<{ category: string }>()).results.map(r => r.category);
  let initial: CourseData = { slug: '', title: '', category: '', access_type: 'free', format: '', level: '', duration: '', summary: '', description: '', learning_outcomes: [], audience: '', provider: 'Spectra CC', price: '', visitors_manual: 0, buyers_manual: 0, access_url: '', image_key: null, publish_state: 'draft' };
  if (id !== 'new') {
    const n = Number(id); if (!Number.isInteger(n) || n < 1) notFound();
    const c = await DB.prepare('SELECT * FROM courses WHERE id=?').bind(n).first<Record<string, string | number | null>>(); if (!c) notFound();
    const s = (k: string) => (c[k] as string) ?? '';
    initial = { id: n, slug: s('slug'), title: s('title'), category: s('category'), access_type: c.access_type as 'free' | 'paid', format: s('format'), level: s('level'), duration: s('duration'), summary: s('summary'), description: s('description'), learning_outcomes: parseJson<string[]>(c.learning_outcomes as string, []), audience: s('audience'), provider: s('provider'), price: s('price'), visitors_manual: Number(c.visitors_manual) || 0, buyers_manual: Number(c.buyers_manual) || 0, access_url: s('access_url'), image_key: (c.image_key as string) || null, publish_state: c.publish_state as 'draft' | 'published' };
  }
  return (<main><h1>{initial.id ? 'Edit course' : 'New course'}</h1><CourseForm key={initial.id ?? 'new'} initial={initial} categories={cats} /></main>);
}
