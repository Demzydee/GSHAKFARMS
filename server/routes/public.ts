// Storefront API: the endpoints listed in src/api/*.ts.
import { randomBytes } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { Readable } from 'node:stream';
import { Hono } from 'hono';
import { applyCoupon, deliveryFee, lagosToday } from '../../src/content/pricing.ts';
import type { CheckoutPayload, Order } from '../../src/types.ts';
import { matchesSearch } from '../../src/utils/search.ts';
import {
  checkPassword, clearFailures, clientIp, consumeResetToken, createResetToken, currentCustomer, endAllCustomerSessions, endCustomerSession,
  hashPassword, passwordProblem, recordFailure, resetTokenValid, siteUrl, startCustomerSession, tooManyAttempts,
} from '../auth.ts';
import { db, getAllContent, getContent, getCoupon, getProductBy, listCategories, listProducts, now } from '../db.ts';
import { paystackEnabled } from '../env.ts';
import { sendMail } from '../mail.ts';
import { mediaPath } from '../media.ts';
import { applyTransaction, initializePayment, loadOrder, PaystackError, validSignature, verifyTransaction, type PaystackTransaction } from '../paystack.ts';
import { money } from '../../src/utils/format.ts';
import { withChildren } from '../../src/utils/categories.ts';

export const publicApi = new Hono();

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- request bodies are checked field by field below
type Body = Record<string, any>;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const s = (v: unknown, max = 300) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const bad = (msg: string) => ({ error: msg });
const publicProduct = <T extends { published?: boolean }>({ published: _p, ...rest }: T) => rest;

publicApi.onError((e, c) => {
  if (e instanceof PaystackError) return c.json(bad(e.message), 502);
  console.error(e);
  return c.json(bad('Something went wrong on the server. Please try again.'), 500);
});

publicApi.get('/content', (c) => {
  c.header('Cache-Control', 'no-cache');
  return c.json(getAllContent());
});

/** Shown categories, leaving out subcategories whose top-level category is hidden. */
function shownCategories() {
  const hidden = new Set(listCategories(true).filter((x) => x.visible === false).map((x) => x.id));
  return listCategories().filter((x) => !x.parentId || !hidden.has(x.parentId));
}

publicApi.get('/categories', (c) => c.json(shownCategories().map(({ visible: _v, ...rest }) => rest)));

publicApi.get('/products', (c) => {
  const { category, tag } = c.req.query();
  const q = c.req.query('q')?.trim().toLowerCase();
  const cats = shownCategories();
  const visibleCats = new Set(cats.map((x) => x.id));
  // A top-level category also shows the products in its subcategories.
  const inCategory = category ? withChildren(cats, category) : undefined;
  const list = listProducts().filter((p) =>
    visibleCats.has(p.categoryId) &&
    (!inCategory || inCategory.has(p.categoryId)) &&
    (!tag || p.tags.includes(tag)) &&
    (!q || matchesSearch(p, q)));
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
  if (!paymentMethods()[body.paymentMethod as keyof ReturnType<typeof paymentMethods>]) return c.json(bad('Choose a payment method.'), 400);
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
    payment: { status: 'unpaid' },
    payload: { customer, address, deliveryDate, deliveryWindow: s(body.deliveryWindow, 40), paymentMethod: body.paymentMethod, couponCode, lines },
  };
  const signedIn = currentCustomer(c);
  db.exec('BEGIN');
  try {
    db.prepare('INSERT INTO orders (id, created_at, status, total, data, customer_id) VALUES (?, ?, ?, ?, ?, ?)')
      .run(order.id, order.createdAt, order.status, order.total, JSON.stringify(order), signedIn?.id ?? null);
    if (couponCode) db.prepare('UPDATE coupons SET uses = uses + 1 WHERE code = ?').run(couponCode);
    db.exec('COMMIT');
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
  // Card orders get their receipt when Paystack confirms the payment instead.
  if (order.payload.paymentMethod !== 'card') void sendMail(customer.email, `We have your order ${order.id}`, orderEmail(order));
  return c.json(order, 201);
});

function orderEmail(order: Order) {
  const p = order.payload;
  const pay = getContent('settings').payments;
  const lines = p.lines.map((l) => `  ${l.quantity} × ${l.name} (${l.size}) ${money((l.price ?? 0) * l.quantity)}`).join('\n');
  const howToPay = p.paymentMethod === 'transfer'
    ? `Please pay ${money(order.total)} by bank transfer to ${pay.accountName}, ${pay.bankName}, account ${pay.accountNumber}, using ${order.id} as the reference.`
    : `You will pay ${money(order.total)} when your order is delivered.`;
  return `Hello ${p.customer.fullName},\n\nThank you for your order ${order.id}.\n\n${lines}\n  Delivery ${money(order.deliveryFee ?? 0)}\n` +
    `${order.discount ? `  Discount −${money(order.discount)}\n` : ''}  Total ${money(order.total)}\n\n${howToPay}\n\n` +
    `Delivery: ${p.deliveryDate} (${p.deliveryWindow}) to ${p.address.street}, ${p.address.city}.\n\nGoldenshak Farms`;
}

publicApi.get('/orders/:id', (c) => {
  const order = loadOrder(c.req.param('id'));
  return order ? c.json(order) : c.json(bad('Order not found'), 404);
});

/* ---------- Payments (Paystack) ---------- */

/** The payment methods checkout may offer right now: the admin's choices, and card only when Paystack keys are set. */
function paymentMethods() {
  const p = getContent('settings').payments;
  return { card: p.card && paystackEnabled(), transfer: p.transfer, pay_on_delivery: p.payOnDelivery };
}
publicApi.get('/payments/methods', (c) => c.json(paymentMethods()));

// Starts (or restarts) a card payment for an order and returns the Paystack page to send the shopper to.
publicApi.post('/orders/:id/pay', async (c) => {
  const order = loadOrder(c.req.param('id'));
  if (!order) return c.json(bad('Order not found'), 404);
  if (order.payload.paymentMethod !== 'card') return c.json(bad('This order is not paid by card.'), 400);
  if (order.payment?.status === 'paid') return c.json(bad('This order is already paid.'), 409);
  if (order.status === 'cancelled') return c.json(bad('This order was cancelled.'), 409);
  if (!paystackEnabled()) return c.json(bad('Card payments are not switched on yet. Please contact us to pay another way.'), 503);
  return c.json(await initializePayment(order, `${siteUrl(c)}/order/${order.id}`));
});

// The shopper lands back on /order/:id?reference=… after paying; the page asks the server to check with Paystack.
publicApi.get('/orders/:id/verify', async (c) => {
  const order = loadOrder(c.req.param('id'));
  const reference = s(c.req.query('reference'), 100);
  if (!order) return c.json(bad('Order not found'), 404);
  const known = db.prepare('SELECT 1 FROM payments WHERE reference = ? AND order_id = ?').get(reference, order.id);
  if (!reference || !known) return c.json(order);
  if (order.payment?.status === 'paid' || !paystackEnabled()) return c.json(order);
  return c.json(applyTransaction(await verifyTransaction(reference), 'return page') ?? order);
});

// Paystack calls this for every payment event. Set it in Paystack: Settings > API Keys & Webhooks > Webhook URL
//   https://<your-site>/api/payments/paystack/webhook
publicApi.post('/payments/paystack/webhook', async (c) => {
  const raw = await c.req.text();
  if (!validSignature(raw, c.req.header('x-paystack-signature'))) return c.json(bad('Invalid signature'), 401);
  const event = JSON.parse(raw) as { event: string; data: PaystackTransaction };
  if (event.event === 'charge.success') {
    // Ask Paystack again rather than trusting the body alone, then apply it.
    const tx = await verifyTransaction(event.data.reference).catch(() => event.data);
    applyTransaction(tx, 'webhook');
  }
  return c.json({ ok: true });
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

publicApi.put('/auth/me', async (c) => {
  const cu = currentCustomer(c);
  if (!cu) return c.json(bad('Please log in again.'), 401);
  const name = s(((await c.req.json().catch(() => ({}))) as Body).name, 120);
  if (!name) return c.json(bad('Enter your name.'), 400);
  db.prepare('UPDATE customers SET name = ? WHERE id = ?').run(name, cu.id);
  return c.json({ id: String(cu.id), name, email: cu.email });
});

publicApi.post('/auth/logout', (c) => {
  endCustomerSession(c);
  return c.json({ ok: true });
});

publicApi.post('/auth/password', async (c) => {
  const cu = currentCustomer(c);
  if (!cu) return c.json(bad('Please log in again.'), 401);
  const body = (await c.req.json().catch(() => ({}))) as Body;
  const row = db.prepare('SELECT password_hash FROM customers WHERE id = ?').get(cu.id) as { password_hash: string };
  if (!checkPassword(String(body.current ?? ''), row.password_hash)) return c.json(bad('Your current password is wrong.'), 400);
  const problem = passwordProblem(body.next, 8);
  if (problem) return c.json(bad(problem), 400);
  db.prepare('UPDATE customers SET password_hash = ? WHERE id = ?').run(hashPassword(body.next), cu.id);
  endAllCustomerSessions(cu.id);
  return c.json({ token: startCustomerSession(cu.id) });
});

// Always answers the same way, so nobody can use it to find out who has an account.
publicApi.post('/auth/forgot', async (c) => {
  const email = s(((await c.req.json().catch(() => ({}))) as Body).email, 200).toLowerCase();
  const key = `cf:${clientIp(c)}`;
  if (tooManyAttempts(key)) return c.json(bad('Too many requests. Try again in 15 minutes.'), 429);
  recordFailure(key);
  if (!EMAIL.test(email)) return c.json(bad('Enter a valid email address.'), 400);
  const row = db.prepare('SELECT id, name FROM customers WHERE email = ?').get(email) as { id: number; name: string } | undefined;
  if (row) {
    const link = `${siteUrl(c)}/reset-password?token=${createResetToken('customer', row.id)}`;
    void sendMail(email, 'Reset your Goldenshak Farms password',
      `Hello ${row.name},\n\nUse this link to choose a new password. It works for one hour:\n${link}\n\nIf you didn't ask for this, you can ignore this email.`);
  }
  return c.json({ ok: true });
});

publicApi.get('/auth/reset/:token', (c) => c.json({ valid: resetTokenValid('customer', c.req.param('token')) }));

publicApi.post('/auth/reset', async (c) => {
  const body = (await c.req.json().catch(() => ({}))) as Body;
  const problem = passwordProblem(body.password, 8);
  if (problem) return c.json(bad(problem), 400);
  const id = consumeResetToken('customer', s(body.token, 100));
  if (!id) return c.json(bad('That reset link has expired or was already used. Ask for a new one.'), 400);
  db.prepare('UPDATE customers SET password_hash = ? WHERE id = ?').run(hashPassword(body.password), id);
  endAllCustomerSessions(id);
  const row = db.prepare('SELECT id, name, email FROM customers WHERE id = ?').get(id) as { id: number; name: string; email: string };
  return c.json({ token: startCustomerSession(id), user: { id: String(row.id), name: row.name, email: row.email } });
});

publicApi.get('/account/orders', (c) => {
  const cu = currentCustomer(c);
  if (!cu) return c.json(bad('Please log in again.'), 401);
  // Orders placed while signed in. (Guest orders aren't matched by email: emails aren't verified, so that would
  // let anyone who registers with someone else's address read their orders.)
  const rows = db.prepare('SELECT data FROM orders WHERE customer_id = ? ORDER BY created_at DESC LIMIT 200').all(cu.id) as { data: string }[];
  return c.json(rows.map((r) => JSON.parse(r.data)));
});

/* ---------- Forms ---------- */

// Sign-up for updates by email or phone (WhatsApp/SMS). `interests` says which updates: slaughter days, newsletter.
const INTERESTS = ['slaughter', 'newsletter'];
publicApi.post('/newsletter', async (c) => {
  const body = (await c.req.json().catch(() => ({}))) as Body;
  const email = s(body.email, 200).toLowerCase();
  const rawPhone = s(body.phone, 40);
  const phone = rawPhone.replace(/[\s().-]/g, '');
  const picked = Array.isArray(body.interests) ? INTERESTS.filter((i) => body.interests.includes(i)) : ['newsletter'];
  const interests = (picked.length ? picked : INTERESTS).join(',');
  if (rawPhone && !email) {
    if (!/^\+?\d{10,15}$/.test(phone)) return c.json(bad('Enter a valid phone number.'), 400);
    db.prepare('INSERT INTO subscriptions (email, phone, interests, created_at) VALUES (NULL, ?, ?, ?) ON CONFLICT(phone) DO UPDATE SET interests = excluded.interests')
      .run(phone, interests, now());
    return c.json({ ok: true });
  }
  if (!EMAIL.test(email)) return c.json(bad('Enter a valid email address.'), 400);
  db.prepare('INSERT INTO subscriptions (email, phone, interests, created_at) VALUES (?, NULL, ?, ?) ON CONFLICT(email) DO UPDATE SET interests = excluded.interests')
    .run(email, interests, now());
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
