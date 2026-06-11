export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

// Demo builds (GitHub Pages) have no backend — route everything to the
// in-browser mock instead. Dynamically imported so real builds don't ship it.
const DEMO = import.meta.env.VITE_DEMO === '1';

export async function api<T>(path: string, opts: RequestInit = {}): Promise<T> {
  if (DEMO) {
    const { mockApi } = await import('./mock');
    return mockApi(path, opts) as Promise<T>;
  }
  const res = await fetch(path, {
    headers: { 'Content-Type': 'application/json' },
    ...opts,
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new ApiError(res.status, body.error ?? res.statusText);
  }
  return res.json() as Promise<T>;
}
