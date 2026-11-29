import { adminRoute } from '@/lib/admin-api';
import { json } from '@/lib/auth';
import { parseCourse, createCourse } from '@/lib/admin/courses';
export const dynamic = 'force-dynamic';
export const GET = adminRoute(async ({ db }) => json({ courses: (await db.prepare('SELECT * FROM courses ORDER BY sort_order').all()).results }));
export const POST = adminRoute(async ({ db, body, log }) => { const r = await createCourse(db, await parseCourse(body, db)); await log('course_create', String(r.id)); return json(r, 201); });
