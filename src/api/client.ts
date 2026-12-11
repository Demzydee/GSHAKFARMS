// Thin HTTP client. When VITE_API_URL is set, requests go to the real backend;
// otherwise the API modules fall back to the in-memory mock catalog.
export const API_URL = import.meta.env.VITE_API_URL as string | undefined;
export const useMock = !API_URL;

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
  if (!res.ok) throw new Error(`API ${res.status}: ${await res.text()}`);
  return res.json() as Promise<T>;
}

/** Simulates network latency for the mock layer. */
export const delay = <T>(value: T, ms = 150) => new Promise<T>((r) => setTimeout(() => r(value), ms));
