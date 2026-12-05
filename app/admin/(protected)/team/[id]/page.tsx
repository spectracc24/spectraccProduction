import { notFound } from 'next/navigation';
import { getEnv } from '@/lib/auth';
import { MemberForm, type MemberData } from '@/components/admin/MemberForm';
import { parseJson } from '@/lib/format';
export const dynamic = 'force-dynamic';
export default async function MemberPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ grp?: string }> }) {
  const { id } = await params, { grp } = await searchParams, { DB } = await getEnv();
  const ds = (await DB.prepare('SELECT id,name FROM disciplines ORDER BY sort_order').all<{ id: number; name: string }>()).results;
  let initial: MemberData = { grp: grp === 'management' ? 'management' : 'expert', name: '', role: '', bio: '', photo_key: null, education: [], experience: [], tags: [], email: '', linkedin: '', website: '', orcid: '', scholar: '', researchgate: '', discipline_ids: [], publish_state: 'draft' };
  if (id !== 'new') {
    const n = Number(id); if (!Number.isInteger(n) || n < 1) notFound();
    const m = await DB.prepare('SELECT * FROM team_members WHERE id=?').bind(n).first<Record<string, string | number | null>>(); if (!m) notFound();
    const di = (await DB.prepare('SELECT discipline_id FROM member_disciplines WHERE member_id=?').bind(n).all<{ discipline_id: number }>()).results.map(r => r.discipline_id);
    const s = (k: string) => (m[k] as string) ?? '';
    initial = { id: n, grp: m.grp as MemberData['grp'], name: s('name'), role: s('role'), bio: s('bio'), photo_key: (m.photo_key as string) || null, education: parseJson<string[]>(m.education as string, []), experience: parseJson<string[]>(m.experience as string, []), tags: parseJson<string[]>(m.tags as string, []), email: s('email'), linkedin: s('linkedin'), website: s('website'), orcid: s('orcid'), scholar: s('scholar'), researchgate: s('researchgate'), discipline_ids: di, publish_state: m.publish_state as MemberData['publish_state'] };
  }
  return (<main><h1>{initial.id ? 'Edit profile' : 'New profile'}</h1><MemberForm key={initial.id ?? 'new'} initial={initial} disciplines={ds} /></main>);
}
