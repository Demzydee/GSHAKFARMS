// Thin HTTP client. Requests go to the Goldenshak server (server/), at /api by default or at VITE_API_URL.
// Set VITE_MOCK=true to run the storefront on the built-in sample data with no server (static previews).
export const useMock = import.meta.env.VITE_MOCK === 'true';
export const API_URL = ((import.meta.env.VITE_API_URL as string | undefined) || '/api').replace(/\/$/, '');

/** An error answer from the server, with its HTTP status (401 means the customer's session has ended). */
export class HttpError extends Error {
  readonly status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function http<T>(path: string, init?: RequestInit): Promise<T> {
  const token = localStorage.getItem('gshak.token');
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init?.headers,
    },
  });
  if (!res.ok) {
    const text = await res.text();
    let message = `Something went wrong (${res.status}). Please try again.`;
    try {
      message = (JSON.parse(text) as { error?: string }).error ?? message;
    } catch { /* not JSON */ }
    throw new HttpError(message, res.status);
  }
  return res.json() as Promise<T>;
}

/** Simulates network latency for the mock layer. */
export const delay = <T>(value: T, ms = 150) => new Promise<T>((r) => setTimeout(() => r(value), ms));
