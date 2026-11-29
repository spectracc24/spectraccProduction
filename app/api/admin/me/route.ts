import { adminOrNull, json } from '@/lib/auth';
export const dynamic = 'force-dynamic';
export async function GET() { const u = await adminOrNull(); return u ? json({ email: u.email }) : json({ error: 'Not signed in.' }, 401); }
