import { getEnv } from '@/lib/auth';
export const dynamic = 'force-dynamic';
const TABLES: [string, string][] = [['team_members', 'Team'], ['projects', 'Projects'], ['case_studies', 'Case studies'], ['publications', 'Publications'], ['courses', 'Courses']];
export default async function Dashboard() {
  const { DB } = await getEnv();
  const rs = await DB.batch(TABLES.map(([t]) => DB.prepare(`SELECT COUNT(*) AS total, COALESCE(SUM(publish_state='published'),0) AS published FROM ${t}`)));
  return (<main><h1>Dashboard</h1><p className="muted">You are signed in with two-factor authentication. Content editors arrive in the next step.</p>
    <div className="adm-grid">{TABLES.map(([, label], i) => { const r = rs[i].results[0] as { total: number; published: number }; return (<div key={label} className="adm-stat"><b>{r.published}</b><span>{label} published</span><small>{r.total - r.published} draft</small></div>); })}</div></main>);
}
