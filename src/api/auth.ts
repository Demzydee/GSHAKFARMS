import type { Order } from '../types';
import { delay, http, useMock } from './client';

export interface User { id: string; name: string; email: string }

// Customer account endpoints (server/routes/public.ts). The token is sent as a Bearer header by http().
//   POST /auth/login     { email, password }        -> { token, user }
//   POST /auth/register  { name, email, password }  -> { token, user }
//   GET  /auth/me  PUT /auth/me { name }  POST /auth/logout  POST /auth/password { current, next } -> { token }
//   POST /auth/forgot { email }   GET /auth/reset/:token -> { valid }   POST /auth/reset { token, password } -> { token, user }
//   GET  /account/orders -> Order[]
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

/** The signed-in customer, or throws if the saved session has expired. */
export const me = (): Promise<User> => (useMock ? delay(JSON.parse(localStorage.getItem('gshak.user') ?? 'null')) : http('/auth/me'));

export const logout = () => (useMock ? delay({ ok: true }) : http<{ ok: true }>('/auth/logout', { method: 'POST' }));

export const updateProfile = (name: string): Promise<User> =>
  useMock ? delay({ ...JSON.parse(localStorage.getItem('gshak.user') ?? '{}'), name }) : http('/auth/me', { method: 'PUT', body: JSON.stringify({ name }) });

export const changePassword = (current: string, next: string) =>
  useMock ? delay({ token: 'mock-token' }) : http<{ token: string }>('/auth/password', { method: 'POST', body: JSON.stringify({ current, next }) });

export const forgotPassword = (email: string) =>
  useMock ? delay({ ok: true }) : http<{ ok: true }>('/auth/forgot', { method: 'POST', body: JSON.stringify({ email }) });

export const checkResetToken = (token: string) =>
  useMock ? delay({ valid: false }) : http<{ valid: boolean }>(`/auth/reset/${encodeURIComponent(token)}`);

export const resetPassword = (token: string, password: string): Promise<AuthResponse> =>
  http('/auth/reset', { method: 'POST', body: JSON.stringify({ token, password }) });

export const myOrders = (): Promise<Order[]> => (useMock ? delay([]) : http('/account/orders'));
