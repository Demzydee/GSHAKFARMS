// Passwords, sessions and the admin sign-in guard.
import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import type { Context, Next } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import { db } from './db.ts';
import { env } from './env.ts';

export type Role = 'owner' | 'editor';
export interface Admin { id: number; email: string; name: string; role: Role }

export function hashPassword(pw: string) {
  const salt = randomBytes(16);
  const key = scryptSync(pw, salt, 64, { N: 16384, r: 8, p: 1 });
  return `scrypt$${salt.toString('base64')}$${key.toString('base64')}`;
}
export function checkPassword(pw: string, stored: string) {
  const [, salt, key] = stored.split('$');
  if (!salt || !key) return false;
  const want = Buffer.from(key, 'base64');
  const got = scryptSync(pw, Buffer.from(salt, 'base64'), want.length, { N: 16384, r: 8, p: 1 });
  return timingSafeEqual(want, got);
}
export function passwordProblem(pw: unknown, min = 10): string | undefined {
  if (typeof pw !== 'string' || pw.length < min) return `Use a password of at least ${min} characters.`;
  if (pw.length > 200) return 'That password is too long.';
}

const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const newToken = () => randomBytes(32).toString('base64url');

/* ---------- Simple sign-in rate limit (per IP and email) ---------- */

const attempts = new Map<string, { n: number; until: number }>();
export function tooManyAttempts(key: string) {
  const a = attempts.get(key);
  return !!a && a.n >= 8 && a.until > Date.now();
}
export function recordFailure(key: string) {
  const a = attempts.get(key);
  const fresh = !a || a.until < Date.now();
  attempts.set(key, { n: fresh ? 1 : a.n + 1, until: Date.now() + 15 * 60_000 });
}
export const clearFailures = (key: string) => attempts.delete(key);
export const clientIp = (c: Context) =>
  (process.env.TRUST_PROXY === 'true' ? c.req.header('x-forwarded-for')?.split(',')[0]?.trim() : undefined) ?? 'local';

/* ---------- Admin sessions (httpOnly cookie) ---------- */

const ADMIN_COOKIE = 'gshak_admin';
const ADMIN_TTL = 12 * 60 * 60 * 1000;

export function startAdminSession(c: Context, adminId: number) {
  const token = newToken();
  db.prepare('DELETE FROM admin_sessions WHERE expires_at < ?').run(Date.now());
  db.prepare('INSERT INTO admin_sessions (token_hash, admin_id, expires_at) VALUES (?, ?, ?)').run(sha(token), adminId, Date.now() + ADMIN_TTL);
  const secure = process.env.COOKIE_SECURE === 'true' || c.req.header('x-forwarded-proto') === 'https' || c.req.url.startsWith('https:');
  setCookie(c, ADMIN_COOKIE, token, { httpOnly: true, sameSite: 'Strict', secure, path: '/api', maxAge: ADMIN_TTL / 1000 });
}
export function endAdminSession(c: Context) {
  const token = getCookie(c, ADMIN_COOKIE);
  if (token) db.prepare('DELETE FROM admin_sessions WHERE token_hash = ?').run(sha(token));
  deleteCookie(c, ADMIN_COOKIE, { path: '/api' });
}
export function endAllSessionsFor(adminId: number) {
  db.prepare('DELETE FROM admin_sessions WHERE admin_id = ?').run(adminId);
}
export function currentAdmin(c: Context): Admin | undefined {
  const token = getCookie(c, ADMIN_COOKIE);
  if (!token) return;
  return db.prepare(`SELECT a.id, a.email, a.name, a.role FROM admin_sessions s JOIN admins a ON a.id = s.admin_id
    WHERE s.token_hash = ? AND s.expires_at > ?`).get(sha(token), Date.now()) as Admin | undefined;
}

type Env = { Variables: { admin: Admin } };
export type AdminEnv = Env;

export async function requireAdmin(c: Context<Env>, next: Next) {
  const admin = currentAdmin(c);
  if (!admin) return c.json({ error: 'Please sign in again.' }, 401);
  c.set('admin', admin);
  await next();
}
export async function requireOwner(c: Context<Env>, next: Next) {
  if (c.get('admin').role !== 'owner') return c.json({ error: 'Only an owner can do that.' }, 403);
  await next();
}

/* ---------- Customer sessions (bearer token, as the storefront already expects) ---------- */

export function startCustomerSession(customerId: number) {
  const token = newToken();
  db.prepare('INSERT INTO customer_sessions (token_hash, customer_id, expires_at) VALUES (?, ?, ?)')
    .run(sha(token), customerId, Date.now() + 30 * 24 * 60 * 60 * 1000);
  return token;
}
export function currentCustomer(c: Context) {
  const token = customerToken(c);
  if (!token) return;
  return db.prepare(`SELECT cu.id, cu.email, cu.name FROM customer_sessions s JOIN customers cu ON cu.id = s.customer_id
    WHERE s.token_hash = ? AND s.expires_at > ?`).get(sha(token), Date.now()) as { id: number; email: string; name: string } | undefined;
}
export function customerToken(c: Context) {
  return c.req.header('authorization')?.replace(/^Bearer /, '') || undefined;
}
export function endCustomerSession(c: Context) {
  const token = customerToken(c);
  if (token) db.prepare('DELETE FROM customer_sessions WHERE token_hash = ?').run(sha(token));
}
export function endAllCustomerSessions(customerId: number) {
  db.prepare('DELETE FROM customer_sessions WHERE customer_id = ?').run(customerId);
}

/* ---------- Password reset links (staff and customers) ---------- */

export type ResetKind = 'admin' | 'customer';
const RESET_TTL = 60 * 60 * 1000; // links work for one hour

/** Makes a one-time reset token and returns it. Any older link for the same person stops working. */
export function createResetToken(kind: ResetKind, userId: number) {
  const token = newToken();
  db.prepare('DELETE FROM password_resets WHERE (kind = ? AND user_id = ?) OR expires_at < ?').run(kind, userId, Date.now());
  db.prepare('INSERT INTO password_resets (token_hash, kind, user_id, expires_at) VALUES (?, ?, ?, ?)').run(sha(token), kind, userId, Date.now() + RESET_TTL);
  return token;
}
/** Uses up a reset token: returns the person's id if it is valid, and deletes it either way. */
export function consumeResetToken(kind: ResetKind, token: string): number | undefined {
  const row = db.prepare('SELECT user_id, expires_at FROM password_resets WHERE token_hash = ? AND kind = ?').get(sha(token), kind) as
    { user_id: number; expires_at: number } | undefined;
  if (!row) return;
  db.prepare('DELETE FROM password_resets WHERE token_hash = ?').run(sha(token));
  return row.expires_at > Date.now() ? row.user_id : undefined;
}
export const resetTokenValid = (kind: ResetKind, token: string) =>
  !!db.prepare('SELECT 1 FROM password_resets WHERE token_hash = ? AND kind = ? AND expires_at > ?').get(sha(token), kind, Date.now());

/** The site's public address: PUBLIC_SITE_URL, or else the address this request came in on. */
export function siteUrl(c: Context) {
  if (env.siteUrl) return env.siteUrl;
  const proto = c.req.header('x-forwarded-proto') ?? new URL(c.req.url).protocol.replace(':', '');
  const host = c.req.header('x-forwarded-host') ?? c.req.header('host') ?? new URL(c.req.url).host;
  return `${proto}://${host}`;
}
