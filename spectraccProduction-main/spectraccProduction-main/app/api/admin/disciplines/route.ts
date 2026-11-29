import { adminRoute } from '@/lib/admin-api';
import { json } from '@/lib/auth';
import { str, HttpError } from '@/lib/validate';
export const dynamic = 'force-dynamic';
export const GET = adminRoute(async ({ db }) => json({ disciplines: (await db.prepare('SELECT d.id,d.name,d.description,d.sort_order,(SELECT COUNT(*) FROM member_disciplines md WHERE md.discipline_id=d.id) AS members FROM disciplines d ORDER BY d.sort_order').all()).results }));
export const POST = adminRoute(async ({ db, body, log }) => {
  const name = str(body, 'name', { max: 80, required: true })!, description = str(body, 'description', { max: 600 });
  if (await db.prepare('SELECT 1 FROM disciplines WHERE lower(name)=lower(?)').bind(name).first()) throw new HttpError(409, 'A discipline with this name already exists.', 'name');
  const next = (await db.prepare('SELECT COALESCE(MAX(sort_order),0)+10 AS n FROM disciplines').first<{ n: number }>())!.n;
  const r = await db.prepare('INSERT INTO disciplines (name,description,sort_order) VALUES (?,?,?) RETURNING id').bind(name, description, next).first<{ id: number }>();
  await log('discipline_create', String(r!.id)); return json({ id: r!.id }, 201);
});
