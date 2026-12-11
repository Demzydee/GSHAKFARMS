// Storefront API: the endpoints listed in src/api/*.ts.
import { randomBytes } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { Readable } from 'node:stream';
import { Hono } from 'hono';
import { applyCoupon, deliveryFee, lagosToday } from '../../src/content/pricing.ts';
import type { CheckoutPayload, Order } from '../../src/types.ts';
import { checkPassword, clearFailures, clientIp, currentCustomer, hashPassword, passwordProblem, recordFailure, startCustomerSession, tooManyAttempts } from '../auth.ts';
import { db, getAllContent, getContent, getCoupon, getProductBy, listCategories, listProducts, now } from '../db.ts';
import { mediaPath } from '../media.ts';

export const publicApi = new Hono();

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- request bodies are checked field by field below
type Body = Record<string, any>;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const s = (v: unknown, max = 300) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const bad = (msg: string) => ({ error: msg });
const publicProduct = <T extends { published?: boolean }>({ published: _p, ...rest }: T) => rest;

publicApi.get('/content', (c) => {
  c.header('Cache-Control', 'no-cache');
  return c.json(getAllContent());
});

publicApi.get('/categories', (c) => c.json(listCategories().map(({ visible: _v, ...rest }) => rest)));

publicApi.get('/products', (c) => {
  const { category, tag } = c.req.query();
  const q = c.req.query('q')?.trim().toLowerCase();
  const visibleCats = new Set(listCategories().map((x) => x.id));
  const list = listProducts().filter((p) =>
    visibleCats.has(p.categoryId) &&
    (!category || p.categoryId === category) &&
    (!tag || p.tags.includes(tag)) &&
    (!q || p.name.toLowerCase().includes(q) || p.categoryId.includes(q)));
  return c.json(list.map(publicProduct));
});

publicApi.get('/products/:slug', (c) => {
  const p = getProductBy('slug', c.req.param('slug'));
  return p && p.published ? c.json(publicProduct(p)) : c.json(bad('Product not found'), 404);
});

publicApi.get('/media/:file', (c) => {
  const path = mediaPath(c.req.param('file'));
  if (!path) return c.notFound();
  c.header('Content-Type', 'image/webp');
  c.header('Cache-Control', 'public, max-age=31536000, immutable');
  return c.body(Readable.toWeb(createReadStream(path)) as ReadableStream);
});

/* ---------- Coupons and orders ---------- */

publicApi.post('/coupons/check', async (c) => {
  const body = (await c.req.json().catch(() => ({}))) as Body;
  const r = applyCoupon(getCoupon(s(body.code, 40)), Number(body.subtotal) || 0, lagosToday());
  return r.ok
    ? c.json({ code: r.coupon.code, description: r.coupon.description, discount: r.discount })
    : c.json(bad(r.reason), 400);
});

publicApi.post('/orders', async (c) => {
  const body = (await c.req.json().catch(() => null)) as CheckoutPayload | null;
  if (!body || !Array.isArray(body.lines) || !body.lines.length) return c.json(bad('Your cart is empty.'), 400);
  if (body.lines.length > 100) return c.json(bad('Too many items in one order.'), 400);
  const customer = { fullName: s(body.customer?.fullName, 120), email: s(body.customer?.email, 200), phone: s(body.customer?.phone, 40) };
  const address = { street: s(body.address?.street), city: s(body.address?.city, 80), state: s(body.address?.state, 80), notes: s(body.address?.notes, 500) || undefined };
  if (!customer.fullName || !EMAIL.test(customer.email) || !customer.phone) return c.json(bad('Please fill in your name, email and phone.'), 400);
  if (!address.street || !address.city || !address.state) return c.json(bad('Please fill in your delivery address.'), 400);
  if (!['card', 'transfer', 'pay_on_delivery'].includes(body.paymentMethod)) return c.json(bad('Choose a payment method.'), 400);
  const deliveryDate = s(body.deliveryDate, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(deliveryDate) || deliveryDate <= lagosToday()) return c.json(bad('Choose a delivery date from tomorrow onwards.'), 400);

  // Recompute every price from the database: the browser's numbers are never trusted.
  const lines = [];
  let subtotal = 0;
  for (const l of body.lines) {
    const p = getProductBy('id', s(l.productId, 60));
    const v = p?.variants.find((x) => x.id === l.variantId);
    const qty = Math.floor(Number(l.quantity));
    if (!p || !p.published || !v) return c.json(bad('An item in your cart is no longer available. Please refresh and try again.'), 409);
    if (!p.inStock) return c.json(bad(`${p.name} is out of stock. Please remove it from your cart.`), 409);
    if (!(qty >= 1 && qty <= 999)) return c.json(bad('Check the quantities in your cart.'), 400);
    subtotal += v.price * qty;
    lines.push({ productId: p.id, variantId: v.id, quantity: qty, name: p.name, size: v.label, price: v.price });
  }
  const settings = getContent('settings');
  const fee = deliveryFee(settings, s(body.deliveryWindow, 40), subtotal);
  if (fee === undefined) return c.json(bad('Choose a delivery window.'), 400);
  let discount = 0;
  let couponCode: string | undefined;
  if (body.couponCode) {
    const r = applyCoupon(getCoupon(s(body.couponCode, 40)), subtotal, lagosToday());
    if (!r.ok) return c.json(bad(r.reason), 400);
    discount = r.discount;
    couponCode = r.coupon.code;
  }
  const order: Order = {
    id: `GLD-${randomBytes(6).toString('hex').toUpperCase()}`,
    createdAt: now(),
    status: 'pending',
    subtotal, discount, deliveryFee: fee,
    total: subtotal - discount + fee,
    payload: { customer, address, deliveryDate, deliveryWindow: s(body.deliveryWindow, 40), paymentMethod: body.paymentMethod, couponCode, lines },
  };
  db.exec('BEGIN');
  try {
    db.prepare('INSERT INTO orders (id, created_at, status, total, data) VALUES (?, ?, ?, ?, ?)').run(order.id, order.createdAt, order.status, order.total, JSON.stringify(order));
    if (couponCode) db.prepare('UPDATE coupons SET uses = uses + 1 WHERE code = ?').run(couponCode);
    db.exec('COMMIT');
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
  return c.json(order, 201);
});

publicApi.get('/orders/:id', (c) => {
  const row = db.prepare('SELECT data FROM orders WHERE id = ?').get(c.req.param('id')) as { data: string } | undefined;
  return row ? c.json(JSON.parse(row.data)) : c.json(bad('Order not found'), 404);
});

/* ---------- Customer accounts ---------- */

publicApi.post('/auth/register', async (c) => {
  const body = (await c.req.json().catch(() => ({}))) as Body;
  const name = s(body.name, 120), email = s(body.email, 200).toLowerCase();
  if (!name || !EMAIL.test(email)) return c.json(bad('Enter your name and a valid email.'), 400);
  const problem = passwordProblem(body.password, 8);
  if (problem) return c.json(bad(problem), 400);
  if (db.prepare('SELECT 1 FROM customers WHERE email = ?').get(email)) return c.json(bad('An account with that email already exists. Try logging in.'), 409);
  const { lastInsertRowid } = db.prepare('INSERT INTO customers (email, name, password_hash, created_at) VALUES (?, ?, ?, ?)').run(email, name, hashPassword(body.password), now());
  const id = Number(lastInsertRowid);
  return c.json({ token: startCustomerSession(id), user: { id: String(id), name, email } });
});

publicApi.post('/auth/login', async (c) => {
  const body = (await c.req.json().catch(() => ({}))) as Body;
  const email = s(body.email, 200).toLowerCase();
  const key = `c:${clientIp(c)}:${email}`;
  if (tooManyAttempts(key)) return c.json(bad('Too many attempts. Try again in 15 minutes.'), 429);
  const row = db.prepare('SELECT id, name, email, password_hash FROM customers WHERE email = ?').get(email) as { id: number; name: string; email: string; password_hash: string } | undefined;
  if (!row || !checkPassword(String(body.password ?? ''), row.password_hash)) {
    recordFailure(key);
    return c.json(bad('Wrong email or password.'), 401);
  }
  clearFailures(key);
  return c.json({ token: startCustomerSession(row.id), user: { id: String(row.id), name: row.name, email: row.email } });
});

publicApi.get('/auth/me', (c) => {
  const cu = currentCustomer(c);
  return cu ? c.json({ id: String(cu.id), name: cu.name, email: cu.email }) : c.json(bad('Not signed in'), 401);
});

/* ---------- Forms ---------- */

publicApi.post('/newsletter', async (c) => {
  const body = (await c.req.json().catch(() => ({}))) as Body;
  const email = s(body.email, 200).toLowerCase();
  if (!EMAIL.test(email)) return c.json(bad('Enter a valid email address.'), 400);
  db.prepare('INSERT OR IGNORE INTO subscribers (email, created_at) VALUES (?, ?)').run(email, now());
  return c.json({ ok: true });
});

const TOPICS = ['order', 'wholesale', 'farm-inputs', 'partnership', 'other'];
publicApi.post('/enquiries', async (c) => {
  const body = (await c.req.json().catch(() => ({}))) as Body;
  const e = { name: s(body.name, 120), email: s(body.email, 200), phone: s(body.phone, 40), topic: TOPICS.includes(body.topic) ? body.topic : 'other', message: s(body.message, 5000) };
  if (!e.name || !EMAIL.test(e.email) || !e.message) return c.json(bad('Please fill in your name, email and message.'), 400);
  const id = `ENQ-${randomBytes(4).toString('hex').toUpperCase()}`;
  db.prepare('INSERT INTO enquiries (id, created_at, data) VALUES (?, ?, ?)').run(id, now(), JSON.stringify(e));
  return c.json({ ok: true, id });
});
