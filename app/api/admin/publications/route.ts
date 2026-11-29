import { adminRoute } from '@/lib/admin-api';
import { json } from '@/lib/auth';
import { parsePublication, createPublication } from '@/lib/admin/publications';
export const dynamic = 'force-dynamic';
export const GET = adminRoute(async ({ db }) => json({ publications: (await db.prepare('SELECT * FROM publications ORDER BY sort_order').all()).results }));
export const POST = adminRoute(async ({ db, body, log }) => { const r = await createPublication(db, await parsePublication(body, db)); await log('publication_create', String(r.id)); return json(r, 201); });
