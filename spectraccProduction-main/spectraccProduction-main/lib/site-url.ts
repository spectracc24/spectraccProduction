import { headers } from 'next/headers';
import { getCloudflareContext } from '@opennextjs/cloudflare';
/** Public base URL: SITE_URL if configured, otherwise the address this request came in on. */
export async function siteBase(): Promise<string> {
  const { env } = await getCloudflareContext({ async: true });
  if (env.SITE_URL) { try { return new URL(env.SITE_URL).origin; } catch { } }
  const h = await headers(), host = h.get('host') || 'localhost';
  return `${/^(localhost|127\.)/.test(host) ? 'http' : 'https'}://${host}`;
}
