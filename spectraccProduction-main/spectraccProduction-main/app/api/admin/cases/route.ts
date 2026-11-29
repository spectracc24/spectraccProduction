import { adminRoute } from '@/lib/admin-api';
import { json } from '@/lib/auth';
import { parseCase, createCase } from '@/lib/admin/cases';
export const dynamic = 'force-dynamic';
export const GET = adminRoute(async ({ db }) => json({ cases: (await db.prepare('SELECT * FROM case_studies ORDER BY sort_order').all()).results }));
export const POST = adminRoute(async ({ db, body, log }) => { const r = await createCase(db, await parseCase(body, db)); await log('case_create', String(r.id)); return json(r, 201); });
