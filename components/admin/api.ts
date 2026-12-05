export type ApiResult<T = Record<string, unknown>> = { ok: boolean; status: number; data: T & { error?: string; field?: string } };
export async function api<T = Record<string, unknown>>(url: string, method: 'POST' | 'PUT' | 'PATCH' | 'DELETE', body?: unknown): Promise<ApiResult<T>> {
  const r = await fetch(url, { method, credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: body === undefined ? (method === 'DELETE' ? undefined : '{}') : JSON.stringify(body) });
  if (r.status === 401) { location.href = '/admin/login'; }
  return { ok: r.ok, status: r.status, data: await r.json().catch(() => ({})) } as ApiResult<T>;
}

/** After a failed save, scroll the first field that shows an error into the middle of the screen (long forms hide it otherwise). */
export function revealFirstError() {
  requestAnimationFrame(() => requestAnimationFrame(() => {
    const el = document.querySelector('.adm-f .adm-err, .adm-list .adm-err, .adm-f.has-error') as HTMLElement | null;
    if (el) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }));
}
