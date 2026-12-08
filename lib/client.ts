'use client';

/** Calls the app's API. Always resolves; errors come back as text. */
export async function api<T = any>(path: string, init?: { method?: string; body?: unknown }): Promise<{ ok: boolean; status: number; data: T & { error?: string; message?: string } }> {
  try {
    const res = await fetch(path, {
      method: init?.method || (init?.body !== undefined ? 'POST' : 'GET'),
      headers: init?.body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      body: init?.body !== undefined ? JSON.stringify(init.body) : undefined,
      cache: 'no-store',
    });
    let data: any = {};
    try {
      data = await res.json();
    } catch {
      /* empty reply */
    }
    if (data && typeof data.error !== 'string' && data.error !== undefined) data.error = 'Something went wrong. Please try again.';
    if (!res.ok && !data?.error) data = { ...data, error: res.status >= 500 ? 'The server had a problem. Please try again.' : 'That didn’t work.' };
    if (res.status === 401 && typeof window !== 'undefined' && !path.startsWith('/api/auth')) {
      window.location.href = '/login';
    }
    return { ok: res.ok && data?.success !== false, status: res.status, data };
  } catch {
    return { ok: false, status: 0, data: { error: 'Can’t reach the server. Check your connection and try again.' } as any };
  }
}
