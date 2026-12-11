import { delay, http, useMock } from './client';

export interface User { id: string; name: string; email: string }

// Expected backend endpoints:
//   POST /auth/login     { email, password }        -> { token, user }
//   POST /auth/register  { name, email, password }  -> { token, user }
// The mock never checks passwords; it only stores a fake session so the UI flow works.

type AuthResponse = { token: string; user: User };

export function login(email: string, password: string): Promise<AuthResponse> {
  if (!useMock) return http('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
  return delay({ token: 'mock-token', user: { id: 'u1', name: email.split('@')[0], email } });
}

export function register(name: string, email: string, password: string): Promise<AuthResponse> {
  if (!useMock) return http('/auth/register', { method: 'POST', body: JSON.stringify({ name, email, password }) });
  return delay({ token: 'mock-token', user: { id: 'u1', name, email } });
}
