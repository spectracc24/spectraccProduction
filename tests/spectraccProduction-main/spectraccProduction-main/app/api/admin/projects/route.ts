import { adminRoute } from '@/lib/admin-api';
import { json } from '@/lib/auth';
import { parseProject, createProject } from '@/lib/admin/projects';
export const dynamic = 'force-dynamic';
export const GET = adminRoute(async ({ db }) => json({ projects: (await db.prepare('SELECT * FROM projects ORDER BY sort_order').all()).results }));
export const POST = adminRoute(async ({ db, body, log }) => { const r = await createProject(db, await parseProject(body, db)); await log('project_create', String(r.id)); return json(r, 201); });
