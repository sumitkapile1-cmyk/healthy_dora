// बॅकएंडशी बोलण्यासाठी एकच छोटा helper + fast in-memory GET cache & deduplication.
// vite.config.ts मधील proxy मुळे '/api' आपोआप http://localhost:5000 ला जातं.

export class ApiError extends Error {
  status: number;
  fieldErrors?: Record<string, string[]>;
  constructor(status: number, message: string, fieldErrors?: Record<string, string[]>) {
    super(message);
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

type Options = {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: unknown;
  /** Skip cache and force network fetch for GET requests */
  fresh?: boolean;
  /** Custom TTL in ms for GET cache (default 20000ms) */
  ttlMs?: number;
};

type CacheEntry = { data: unknown; ts: number };

const getCache = new Map<string, CacheEntry>();
const inFlight = new Map<string, Promise<unknown>>();
const DEFAULT_TTL_MS = 20_000;

function shouldSkipCache(path: string): boolean {
  return path.startsWith('/admin/live-feed') || path.startsWith('/auth/');
}

function invalidateCache(path: string): void {
  const base = path.split('?')[0];
  // Clear matching collection prefixes on any mutation so views stay accurate
  if (base.includes('/products') || base.includes('/stock')) {
    for (const key of Array.from(getCache.keys())) {
      if (key.includes('/products') || key.includes('/dashboard') || key.includes('/categories')) {
        getCache.delete(key);
      }
    }
    return;
  }
  if (base.includes('/categories')) {
    for (const key of Array.from(getCache.keys())) {
      if (key.includes('/categories') || key.includes('/dashboard')) {
        getCache.delete(key);
      }
    }
    return;
  }
  if (base.includes('/orders') || base.includes('/payments')) {
    for (const key of Array.from(getCache.keys())) {
      if (key.includes('/orders') || key.includes('/payments') || key.includes('/dashboard') || key.includes('/customers')) {
        getCache.delete(key);
      }
    }
    return;
  }
  if (base.includes('/coupons')) {
    for (const key of Array.from(getCache.keys())) {
      if (key.includes('/coupons')) getCache.delete(key);
    }
    return;
  }
  if (base.includes('/enquiries')) {
    for (const key of Array.from(getCache.keys())) {
      if (key.includes('/enquiries') || key.includes('/dashboard')) getCache.delete(key);
    }
    return;
  }
  if (base.includes('/content')) {
    for (const key of Array.from(getCache.keys())) {
      if (key.includes('/content')) getCache.delete(key);
    }
    return;
  }
  // Fallback: clear cache entries sharing the first two path segments
  const prefix = base.split('/').slice(0, 3).join('/');
  for (const key of Array.from(getCache.keys())) {
    if (key.startsWith(prefix)) getCache.delete(key);
  }
}

export function apiPeek<T>(path: string): T | undefined {
  const entry = getCache.get(path);
  return entry ? (entry.data as T) : undefined;
}

export function clearApiCache(): void {
  getCache.clear();
}

export async function api<T>(path: string, { method = 'GET', body, fresh = false, ttlMs = DEFAULT_TTL_MS }: Options = {}): Promise<T> {
  const isGet = method === 'GET';
  const cacheable = isGet && !shouldSkipCache(path);

  if (cacheable && !fresh) {
    const cached = getCache.get(path);
    if (cached && Date.now() - cached.ts < ttlMs) {
      return cached.data as T;
    }
    const pending = inFlight.get(path);
    if (pending) return pending as Promise<T>;
  }

  const reqPromise = (async () => {
    const res = await fetch(`/api${path}`, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      credentials: 'include', // login cookie (token) बरोबर पाठवण्यासाठी
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new ApiError(res.status, data.message || 'Something went wrong', data.errors);
    if (cacheable) {
      getCache.set(path, { data, ts: Date.now() });
    } else if (!isGet) {
      invalidateCache(path);
    }
    return data as T;
  })();

  if (cacheable) {
    inFlight.set(path, reqPromise);
    try {
      return await reqPromise;
    } finally {
      inFlight.delete(path);
    }
  }

  return reqPromise;
}
