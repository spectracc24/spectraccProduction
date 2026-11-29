import { adminOrNull, getEnv, json, sameOriginJson, clientIpHash, audit, type AdminUser } from './auth';
import { HttpError, obj } from './validate';
import { headers } from 'next/headers';

type Ctx<P> = { env: CloudflareEnv; db: D1Database; user: AdminUser; params: P; body: Record<string, unknown>; req: Request; log: (action: string, detail?: string) => Promise<void> };
/** Wraps an admin API handler: signed-in session required (401), same-origin JSON required for writes (403), validation errors become 400. */
export function adminRoute<P = Record<string, never>>(handler: (c: Ctx<P>) => Promise<Response>, o: { raw?: boolean } = {}) {
  return async (req: Request, ctx: { params: Promise<P> }): Promise<Response> => {
    try {
      const user = await adminOrNull(); if (!user) return json({ error: 'Not signed in.' }, 401);
      const write = req.method !== 'GET' && req.method !== 'HEAD';
      if (write) {
        if (o.raw) { const h = await headers(), origin = h.get('origin'), host = h.get('host'); let same = false; try { same = !!origin && !!host && new URL(origin).host === host; } catch { } if (!same) return json({ error: 'Bad request.' }, 403); }
        else if (!(await sameOriginJson())) return json({ error: 'Bad request.' }, 403);
      }
      const env = await getEnv();
      let body: Record<string, unknown> = {};
      if (write && !o.raw && req.method !== 'DELETE') { try { body = obj(await req.json()); } catch (e) { if (e instanceof HttpError) throw e; throw new HttpError(400, 'Invalid JSON.'); } }
      const ipHash = await clientIpHash(env.AUTH_SECRET);
      return await handler({ env, db: env.DB, user, params: await ctx.params, body, req, log: (a, d) => audit(env.DB, user.id, a, ipHash, d) });
    } catch (e) {
      if (e instanceof HttpError) return json({ error: e.message, field: e.field }, e.status);
      console.error('admin api error', e); return json({ error: 'Something went wrong.' }, 500);
    }
  };
}
