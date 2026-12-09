// बॅकएंडशी बोलण्यासाठी एकच छोटा helper. सगळी पाने (Login, Cart, Shop...) हाच वापरतील.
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

type Options = { method?: 'GET' | 'POST' | 'PUT' | 'DELETE'; body?: unknown };

export async function api<T>(path: string, { method = 'GET', body }: Options = {}): Promise<T> {
  const res = await fetch(`/api${path}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    credentials: 'include', // login cookie (token) बरोबर पाठवण्यासाठी
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data.message || 'Something went wrong', data.errors);
  return data as T;
}