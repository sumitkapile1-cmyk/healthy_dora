// बॅकएंडशी बोलण्यासाठी एकच छोटा helper + fast memory & sessionStorage GET cache + deduplication.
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
  /** Custom TTL in ms for GET cache (default 60000ms) */
  ttlMs?: number;
};

type CacheEntry = { data: unknown; ts: number };

const STORAGE_PREFIX = 'dora-cache:';
const getCache = new Map<string, CacheEntry>();
const inFlight = new Map<string, Promise<unknown>>();
const DEFAULT_TTL_MS = 60_000;

function readStorage(path: string): CacheEntry | undefined {
  try {
    const raw = sessionStorage.getItem(STORAGE_PREFIX + path);
    if (!raw) return undefined;
    const parsed = JSON.parse(raw) as CacheEntry;
    if (parsed && typeof parsed.ts === 'number') {
      getCache.set(path, parsed);
      return parsed;
    }
  } catch {
    /* ignore storage errors */
  }
  return undefined;
}

function writeStorage(path: string, entry: CacheEntry): void {
  try {
    sessionStorage.setItem(STORAGE_PREFIX + path, JSON.stringify(entry));
  } catch {
    /* ignore quota errors (e.g. large base64 payloads) */
  }
}

function deleteEntry(key: string): void {
  getCache.delete(key);
  try {
    sessionStorage.removeItem(STORAGE_PREFIX + key);
  } catch {
    /* ignore */
  }
}

function shouldSkipCache(path: string): boolean {
  return path.startsWith('/admin/live-feed') || path.startsWith('/auth/');
}

function invalidateCache(path: string): void {
  const base = path.split('?')[0];
  const allKeys = new Set<string>(getCache.keys());
  try {
    for (let i = 0; i < sessionStorage.length; i += 1) {
      const k = sessionStorage.key(i);
      if (k && k.startsWith(STORAGE_PREFIX)) allKeys.add(k.slice(STORAGE_PREFIX.length));
    }
  } catch {
    /* ignore */
  }

  const shouldDrop = (key: string) => {
    if (base.includes('/products') || base.includes('/stock')) {
      return key.includes('/products') || key.includes('/stats') || key.includes('/categories');
    }
    if (base.includes('/categories')) {
      return key.includes('/categories') || key.includes('/stats');
    }
    if (base.includes('/orders') || base.includes('/payments')) {
      return key.includes('/orders') || key.includes('/payments') || key.includes('/stats') || key.includes('/customers');
    }
    if (base.includes('/coupons')) return key.includes('/coupons');
    if (base.includes('/enquiries')) return key.includes('/enquiries') || key.includes('/stats');
    if (base.includes('/content')) return key.includes('/content');
    const prefix = base.split('/').slice(0, 3).join('/');
    return key.startsWith(prefix);
  };

  for (const key of allKeys) {
    if (shouldDrop(key)) deleteEntry(key);
  }
}

export function apiPeek<T>(path: string): T | undefined {
  const mem = getCache.get(path);
  if (mem) return mem.data as T;
  const stored = readStorage(path);
  return stored ? (stored.data as T) : undefined;
}

export function clearApiCache(): void {
  getCache.clear();
  try {
    const remove: string[] = [];
    for (let i = 0; i < sessionStorage.length; i += 1) {
      const k = sessionStorage.key(i);
      if (k && k.startsWith(STORAGE_PREFIX)) remove.push(k);
    }
    remove.forEach((k) => sessionStorage.removeItem(k));
  } catch {
    /* ignore */
  }
}

export async function api<T>(path: string, { method = 'GET', body, fresh = false, ttlMs = DEFAULT_TTL_MS }: Options = {}): Promise<T> {
  const isGet = method === 'GET';
  const cacheable = isGet && !shouldSkipCache(path);

  if (cacheable && !fresh) {
    const cached = getCache.get(path) || readStorage(path);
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
      const entry = { data, ts: Date.now() };
      getCache.set(path, entry);
      writeStorage(path, entry);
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
