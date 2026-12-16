// Admin API. Every route except setup and sign-in needs a signed-in staff member (cookie session).
import { randomBytes } from 'node:crypto';
import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { contentSchemas, categorySchema, couponSchema, productSchema } from '../../src/content/editors.ts';
import { slugify, validate, ValidationError } from '../../src/content/schema.ts';
import type { ContentKey, Coupon, Policy } from '../../src/content/types.ts';
import type { OrderStatus, PaymentStatus, Review, Variant } from '../../src/types.ts';
import {
  checkPassword, clearFailures, clientIp, consumeResetToken, createResetToken, currentAdmin, endAdminSession, endAllSessionsFor,
  hashPassword, passwordProblem, recordFailure, requireAdmin, requireOwner, resetTokenValid, siteUrl, startAdminSession, tooManyAttempts,
  type AdminEnv, type Role,
} from '../auth.ts';
import { sendMail } from '../mail.ts';
import { loadOrder, saveOrder } from '../paystack.ts';
import {
  contentMeta, db, getContent, getCoupon, getProductBy, listCategories, listCoupons, listProducts, logActivity, now,
  saveCategory, saveCoupon, saveProduct, setContent, type StoredCategory, type StoredProduct,
} from '../db.ts';
import { bundledImages, deleteMedia, MAX_UPLOAD_BYTES, saveUpload } from '../media.ts';

export const adminApi = new Hono<AdminEnv>();

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const err = (msg: string) => ({ error: msg });
const body = async (c: { req: { json: () => Promise<unknown> } }) => ((await c.req.json().catch(() => ({}))) ?? {}) as Record<string, unknown>;
const adminCount = () => (db.prepare('SELECT COUNT(*) n FROM admins').get() as { n: number }).n;
const rid = (n = 4) => randomBytes(n).toString('hex');

adminApi.onError((e, c) => {
  if (e instanceof ValidationError) return c.json(err(e.message), 400);
  console.error(e);
  return c.json(err('Something went wrong on the server.'), 500);
});

/* ---------- Setup and sign-in ---------- */

adminApi.get('/session', (c) => c.json({ needsSetup: adminCount() === 0, admin: currentAdmin(c) ?? null }));

adminApi.post('/setup', async (c) => {
  if (adminCount() > 0) return c.json(err('Setup is already done. Sign in instead.'), 409);
  const b = await body(c);
  const name = String(b.name ?? '').trim().slice(0, 80), email = String(b.email ?? '').trim().toLowerCase();
  if (!name || !EMAIL.test(email)) return c.json(err('Enter your name and a valid email.'), 400);
  const problem = passwordProblem(b.password);
  if (problem) return c.json(err(problem), 400);
  const { lastInsertRowid } = db.prepare('INSERT INTO admins (email, name, role, password_hash, created_at) VALUES (?, ?, ?, ?, ?)')
    .run(email, name, 'owner', hashPassword(String(b.password)), now());
  startAdminSession(c, Number(lastInsertRowid));
  logActivity(name, 'set up', 'the admin panel');
  return c.json({ admin: { id: Number(lastInsertRowid), email, name, role: 'owner' } });
});

adminApi.post('/login', async (c) => {
  const b = await body(c);
  const email = String(b.email ?? '').trim().toLowerCase();
  const key = `a:${clientIp(c)}:${email}`;
  if (tooManyAttempts(key)) return c.json(err('Too many attempts. Try again in 15 minutes.'), 429);
  const row = db.prepare('SELECT id, email, name, role, password_hash FROM admins WHERE email = ?').get(email) as
    { id: number; email: string; name: string; role: Role; password_hash: string } | undefined;
  if (!row || !checkPassword(String(b.password ?? ''), row.password_hash)) {
    recordFailure(key);
    return c.json(err('Wrong email or password.'), 401);
  }
  clearFailures(key);
  startAdminSession(c, row.id);
  return c.json({ admin: { id: row.id, email: row.email, name: row.name, role: row.role } });
});

adminApi.post('/logout', (c) => {
  endAdminSession(c);
  return c.json({ ok: true });
});

// Forgotten password: emails a one-hour reset link. Answers the same whether or not the email has an account.
adminApi.post('/password/forgot', async (c) => {
  const email = String((await body(c)).email ?? '').trim().toLowerCase();
  const key = `af:${clientIp(c)}`;
  if (tooManyAttempts(key)) return c.json(err('Too many requests. Try again in 15 minutes.'), 429);
  recordFailure(key);
  if (!EMAIL.test(email)) return c.json(err('Enter a valid email address.'), 400);
  const row = db.prepare('SELECT id, name FROM admins WHERE email = ?').get(email) as { id: number; name: string } | undefined;
  if (row) {
    const link = `${siteUrl(c)}/admin/reset-password?token=${createResetToken('admin', row.id)}`;
    void sendMail(email, 'Reset your Goldenshak admin password',
      `Hello ${row.name},\n\nUse this link to choose a new password for the Goldenshak Farms admin panel. It works for one hour:\n${link}\n\nIf you didn't ask for this, you can ignore this email; your password has not changed.`);
  }
  return c.json({ ok: true });
});

adminApi.get('/password/reset/:token', (c) => c.json({ valid: resetTokenValid('admin', c.req.param('token')) }));

adminApi.post('/password/reset', async (c) => {
  const b = await body(c);
  const problem = passwordProblem(b.password);
  if (problem) return c.json(err(problem), 400);
  const id = consumeResetToken('admin', String(b.token ?? ''));
  if (!id) return c.json(err('That reset link has expired or was already used. Ask for a new one.'), 400);
  db.prepare('UPDATE admins SET password_hash = ? WHERE id = ?').run(hashPassword(String(b.password)), id);
  endAllSessionsFor(id);
  startAdminSession(c, id);
  const who = db.prepare('SELECT name FROM admins WHERE id = ?').get(id) as { name: string };
  logActivity(who.name, 'reset their password', 'by email link');
  return c.json({ ok: true });
});

/* ---------- Everything below needs a signed-in staff member ---------- */

adminApi.use('*', requireAdmin);

adminApi.post('/me/password', async (c) => {
  const me = c.get('admin');
  const b = await body(c);
  const row = db.prepare('SELECT password_hash FROM admins WHERE id = ?').get(me.id) as { password_hash: string };
  if (!checkPassword(String(b.current ?? ''), row.password_hash)) return c.json(err('Your current password is wrong.'), 400);
  const problem = passwordProblem(b.next);
  if (problem) return c.json(err(problem), 400);
  db.prepare('UPDATE admins SET password_hash = ? WHERE id = ?').run(hashPassword(String(b.next)), me.id);
  endAllSessionsFor(me.id);
  startAdminSession(c, me.id);
  return c.json({ ok: true });
});

adminApi.get('/overview', (c) => {
  const n = (sql: string) => (db.prepare(sql).get() as { n: number }).n;
  return c.json({
    products: n('SELECT COUNT(*) n FROM products'),
    hiddenProducts: n('SELECT COUNT(*) n FROM products WHERE published = 0'),
    outOfStock: listProducts(true).filter((p) => !p.inStock).length,
    categories: n('SELECT COUNT(*) n FROM categories'),
    orders: n('SELECT COUNT(*) n FROM orders'),
    pendingOrders: n("SELECT COUNT(*) n FROM orders WHERE status = 'pending'"),
    paidOrders: n("SELECT COUNT(*) n FROM orders WHERE json_extract(data, '$.payment.status') = 'paid'"),
    revenue: n("SELECT COALESCE(SUM(total), 0) n FROM orders WHERE json_extract(data, '$.payment.status') = 'paid'"),
    newMessages: n('SELECT COUNT(*) n FROM enquiries WHERE handled = 0'),
    subscribers: n('SELECT COUNT(*) n FROM subscriptions'),
    activity: db.prepare('SELECT at, who, action, target FROM activity ORDER BY id DESC LIMIT 12').all(),
  });
});

/* ---------- Products ---------- */

adminApi.get('/products', (c) => c.json(listProducts(true)));
adminApi.get('/products/:id', (c) => {
  const p = getProductBy('id', c.req.param('id'));
  return p ? c.json(p) : c.json(err('Product not found'), 404);
});

function cleanProduct(raw: unknown, id: string): StoredProduct {
  const v = validate<Omit<StoredProduct, 'id' | 'rating'> & { badge: string; icon: string }>(productSchema, raw);
  const slug = slugify(v.slug || v.name);
  if (!slug) throw new ValidationError('Web address', 'needs at least one letter or number');
  const clash = getProductBy('slug', slug);
  if (clash && clash.id !== id) throw new ValidationError('Web address', `“${slug}” is already used by ${clash.name}`);
  if (!listCategories(true).some((x) => x.id === v.categoryId)) throw new ValidationError('Category', 'does not exist');
  const variants: Variant[] = v.variants.map(({ compareAt, ...x }) => ({
    ...x, id: x.id || `${slug}-${rid(3)}`, ...(compareAt && compareAt > x.price ? { compareAt } : {}),
  }));
  const gallery = (v.gallery ?? []).filter((g) => g.image);
  const reviews: Review[] = v.reviews.map((r) => ({ ...r, id: r.id || `r-${rid(4)}`, rating: Math.round(r.rating) }));
  const rating = reviews.length ? Math.round((reviews.reduce((s, r) => s + r.rating, 0) / reviews.length) * 10) / 10 : undefined;
  return {
    ...v, id, slug, variants, reviews, rating, gallery: gallery.length ? gallery : undefined,
    icon: (v.icon || 'package') as StoredProduct['icon'],
    badge: (v.badge || undefined) as StoredProduct['badge'],
    image: v.image || undefined,
  };
}

adminApi.post('/products', async (c) => {
  const p = cleanProduct(await body(c), `p-${rid(5)}`);
  saveProduct(p);
  logActivity(c.get('admin').name, 'added product', p.name);
  return c.json(p, 201);
});
adminApi.put('/products/:id', async (c) => {
  const id = c.req.param('id');
  if (!getProductBy('id', id)) return c.json(err('Product not found'), 404);
  const p = cleanProduct(await body(c), id);
  saveProduct(p);
  logActivity(c.get('admin').name, 'updated product', p.name);
  return c.json(p);
});
adminApi.delete('/products/:id', (c) => {
  const p = getProductBy('id', c.req.param('id'));
  if (!p) return c.json(err('Product not found'), 404);
  db.prepare('DELETE FROM products WHERE id = ?').run(p.id);
  logActivity(c.get('admin').name, 'deleted product', p.name);
  return c.json({ ok: true });
});

/* ---------- Categories ---------- */

adminApi.get('/categories', (c) => c.json(listCategories(true)));

function cleanCategory(raw: unknown, fixedId?: string): StoredCategory {
  const v = validate<StoredCategory & { icon: string }>(categorySchema, raw);
  const id = fixedId ?? slugify(v.id || v.name);
  if (!id) throw new ValidationError('Web address', 'needs at least one letter or number');
  // Two levels only: a subcategory's parent must be an existing top-level category, and a category that has
  // subcategories of its own can't be moved under another one.
  const all = listCategories(true);
  const parentId = v.parentId || undefined;
  if (parentId) {
    const parent = all.find((x) => x.id === parentId);
    if (!parent || parent.id === id) throw new ValidationError('Sits under', 'must be another top-level category');
    if (parent.parentId) throw new ValidationError('Sits under', `${parent.name} is itself a subcategory: pick a top-level category`);
    if (all.some((x) => x.parentId === id)) throw new ValidationError('Sits under', 'this category has subcategories of its own, so it must stay top-level');
  }
  return { ...v, id, parentId, icon: (v.icon || 'package') as StoredCategory['icon'], tint: v.tint || 'slate', image: v.image || undefined };
}
adminApi.post('/categories', async (c) => {
  const cat = cleanCategory(await body(c));
  if (listCategories(true).some((x) => x.id === cat.id)) return c.json(err(`A category with the web address “${cat.id}” already exists.`), 409);
  saveCategory(cat);
  logActivity(c.get('admin').name, 'added category', cat.name);
  return c.json(cat, 201);
});
adminApi.put('/categories/:id', async (c) => {
  const id = c.req.param('id');
  if (!listCategories(true).some((x) => x.id === id)) return c.json(err('Category not found'), 404);
  const cat = cleanCategory(await body(c), id);
  saveCategory(cat);
  logActivity(c.get('admin').name, 'updated category', cat.name);
  return c.json(cat);
});
adminApi.delete('/categories/:id', (c) => {
  const id = c.req.param('id');
  const used = (db.prepare('SELECT COUNT(*) n FROM products WHERE category_id = ?').get(id) as { n: number }).n;
  if (used) return c.json(err(`${used} product${used === 1 ? ' is' : 's are'} still in this category. Move or delete them first.`), 409);
  const subs = listCategories(true).filter((x) => x.parentId === id).length;
  if (subs) return c.json(err(`${subs} subcategor${subs === 1 ? 'y sits' : 'ies sit'} under this category. Move or delete them first.`), 409);
  const cat = listCategories(true).find((x) => x.id === id);
  db.prepare('DELETE FROM categories WHERE id = ?').run(id);
  logActivity(c.get('admin').name, 'deleted category', cat?.name ?? id);
  return c.json({ ok: true });
});
adminApi.post('/categories/order', async (c) => {
  const ids = (await body(c)).ids;
  if (!Array.isArray(ids)) return c.json(err('Send the category order as a list.'), 400);
  const set = db.prepare('UPDATE categories SET sort = ? WHERE id = ?');
  ids.forEach((id, i) => set.run(i, String(id)));
  logActivity(c.get('admin').name, 'reordered', 'categories');
  return c.json(listCategories(true));
});

/* ---------- Coupons ---------- */

adminApi.get('/coupons', (c) => c.json(listCoupons()));
function cleanCoupon(raw: unknown, fixedCode?: string): Coupon {
  const v = validate<Coupon>(couponSchema, raw);
  const code = fixedCode ?? v.code.toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  if (!code) throw new ValidationError('Code', 'needs letters or numbers');
  if (v.type === 'percent' && v.value > 100) throw new ValidationError('Amount', 'can’t be more than 100%');
  if (v.startsAt && v.endsAt && v.endsAt < v.startsAt) throw new ValidationError('Ends on', 'must be after the start date');
  return { ...v, code, maxUses: Math.floor(v.maxUses) };
}
adminApi.post('/coupons', async (c) => {
  const cp = cleanCoupon(await body(c));
  if (getCoupon(cp.code)) return c.json(err(`The code ${cp.code} already exists.`), 409);
  saveCoupon(cp);
  logActivity(c.get('admin').name, 'added coupon', cp.code);
  return c.json(cp, 201);
});
adminApi.put('/coupons/:code', async (c) => {
  const existing = getCoupon(c.req.param('code'));
  if (!existing) return c.json(err('Coupon not found'), 404);
  const cp = cleanCoupon(await body(c), existing.code);
  saveCoupon(cp);
  logActivity(c.get('admin').name, 'updated coupon', cp.code);
  return c.json(cp);
});
adminApi.delete('/coupons/:code', (c) => {
  db.prepare('DELETE FROM coupons WHERE code = ?').run(c.req.param('code'));
  logActivity(c.get('admin').name, 'deleted coupon', c.req.param('code'));
  return c.json({ ok: true });
});

/* ---------- Site content ---------- */

const CONTENT_LABELS: Record<ContentKey, string> = {
  settings: 'store settings', header: 'header', footer: 'footer', home: 'home page', faq: 'FAQ page', about: 'About page',
  contact: 'Contact page', policies: 'policy pages',
};
const isKey = (k: string): k is ContentKey => k in contentSchemas;

adminApi.get('/content', (c) => c.json(contentMeta()));
adminApi.get('/content/:key', (c) => {
  const key = c.req.param('key');
  return isKey(key) ? c.json(getContent(key)) : c.json(err('Unknown section'), 404);
});
adminApi.put('/content/:key', async (c) => {
  const key = c.req.param('key');
  if (!isKey(key)) return c.json(err('Unknown section'), 404);
  const value = validate(contentSchemas[key], await body(c));
  if (key === 'policies') {
    const items = (value as { items: Policy[] }).items;
    const seen = new Set<string>();
    for (const p of items) {
      p.slug = slugify(p.slug || p.title);
      if (seen.has(p.slug)) throw new ValidationError('Policy pages', `two policies use the web address “${p.slug}”`);
      seen.add(p.slug);
    }
  }
  setContent(key, value, c.get('admin').name);
  logActivity(c.get('admin').name, 'updated', `the ${CONTENT_LABELS[key]}`);
  return c.json(value);
});

/* ---------- Photos ---------- */

adminApi.get('/media', (c) => c.json({
  uploads: db.prepare('SELECT id, name, alt, width, height, bytes, created_at FROM media ORDER BY created_at DESC').all()
    .map((m) => ({ ...(m as object), ref: `media/${(m as { id: string }).id}` })),
  bundled: bundledImages(),
}));
adminApi.post('/media', bodyLimit({ maxSize: MAX_UPLOAD_BYTES, onError: (c) => c.json(err('That photo is too big. The limit is 15 MB.'), 413) }), async (c) => {
  const form = await c.req.parseBody();
  const file = form.file;
  if (!(file instanceof File)) return c.json(err('Choose a photo to upload.'), 400);
  try {
    const saved = await saveUpload(file);
    logActivity(c.get('admin').name, 'uploaded photo', file.name.slice(0, 80));
    return c.json(saved, 201);
  } catch {
    return c.json(err('That file is not a photo we can use. Try a JPG, PNG or WebP.'), 400);
  }
});
adminApi.patch('/media/:id', async (c) => {
  const alt = String((await body(c)).alt ?? '').slice(0, 300);
  db.prepare('UPDATE media SET alt = ? WHERE id = ?').run(alt, c.req.param('id'));
  return c.json({ ok: true });
});
adminApi.delete('/media/:id', (c) => {
  deleteMedia(c.req.param('id'));
  logActivity(c.get('admin').name, 'deleted photo', c.req.param('id'));
  return c.json({ ok: true });
});

/* ---------- Orders, messages and subscribers ---------- */

const STATUSES: OrderStatus[] = ['pending', 'confirmed', 'out_for_delivery', 'delivered', 'cancelled'];
adminApi.get('/orders', (c) => c.json(
  (db.prepare('SELECT data FROM orders ORDER BY created_at DESC LIMIT 500').all() as { data: string }[]).map((r) => JSON.parse(r.data)),
));
const PAYMENT_STATUSES: PaymentStatus[] = ['unpaid', 'paid', 'failed', 'refunded'];
// Change an order's delivery status and/or its payment status (e.g. mark a bank transfer as paid).
adminApi.patch('/orders/:id', async (c) => {
  const b = await body(c);
  const status = b.status as OrderStatus | undefined, paymentStatus = b.paymentStatus as PaymentStatus | undefined;
  if (status !== undefined && !STATUSES.includes(status)) return c.json(err('Unknown status'), 400);
  if (paymentStatus !== undefined && !PAYMENT_STATUSES.includes(paymentStatus)) return c.json(err('Unknown payment status'), 400);
  const order = loadOrder(c.req.param('id'));
  if (!order) return c.json(err('Order not found'), 404);
  const me = c.get('admin').name;
  if (status) {
    order.status = status;
    logActivity(me, `marked ${status.replace(/_/g, ' ')}`, `order ${order.id}`);
  }
  if (paymentStatus) {
    const was = order.payment ?? { status: 'unpaid' };
    order.payment = paymentStatus === 'paid' && was.status !== 'paid'
      ? { ...was, status: 'paid', provider: was.provider ?? 'manual', paidAt: now(), markedBy: me }
      : { ...was, status: paymentStatus };
    logActivity(me, `marked ${paymentStatus}`, `order ${order.id}`);
  }
  saveOrder(order);
  return c.json(order);
});

adminApi.get('/enquiries', (c) => c.json(
  (db.prepare('SELECT id, created_at, handled, data FROM enquiries ORDER BY created_at DESC LIMIT 500').all() as { id: string; created_at: string; handled: number; data: string }[])
    .map((r) => ({ id: r.id, createdAt: r.created_at, handled: !!r.handled, ...JSON.parse(r.data) })),
));
adminApi.patch('/enquiries/:id', async (c) => {
  db.prepare('UPDATE enquiries SET handled = ? WHERE id = ?').run((await body(c)).handled ? 1 : 0, c.req.param('id'));
  return c.json({ ok: true });
});
adminApi.get('/subscribers', (c) => c.json(
  (db.prepare('SELECT id, email, phone, interests, created_at FROM subscriptions ORDER BY created_at DESC').all() as { interests: string }[])
    .map((r) => ({ ...r, interests: r.interests.split(',').filter(Boolean) })),
));

/* ---------- Staff accounts (owners only) ---------- */

adminApi.get('/staff', requireOwner, (c) => c.json(db.prepare('SELECT id, email, name, role, created_at FROM admins ORDER BY id').all()));
adminApi.post('/staff', requireOwner, async (c) => {
  const b = await body(c);
  const name = String(b.name ?? '').trim().slice(0, 80), email = String(b.email ?? '').trim().toLowerCase();
  const role: Role = b.role === 'owner' ? 'owner' : 'editor';
  if (!name || !EMAIL.test(email)) return c.json(err('Enter a name and a valid email.'), 400);
  const problem = passwordProblem(b.password);
  if (problem) return c.json(err(problem), 400);
  if (db.prepare('SELECT 1 FROM admins WHERE email = ?').get(email)) return c.json(err('Someone already uses that email.'), 409);
  db.prepare('INSERT INTO admins (email, name, role, password_hash, created_at) VALUES (?, ?, ?, ?, ?)').run(email, name, role, hashPassword(String(b.password)), now());
  logActivity(c.get('admin').name, 'added staff member', name);
  return c.json({ ok: true }, 201);
});
adminApi.patch('/staff/:id', requireOwner, async (c) => {
  const id = Number(c.req.param('id'));
  const b = await body(c);
  const target = db.prepare('SELECT id, name, role FROM admins WHERE id = ?').get(id) as { id: number; name: string; role: Role } | undefined;
  if (!target) return c.json(err('Staff member not found'), 404);
  if (b.role === 'owner' || b.role === 'editor') {
    const owners = (db.prepare("SELECT COUNT(*) n FROM admins WHERE role = 'owner'").get() as { n: number }).n;
    if (target.role === 'owner' && b.role === 'editor' && owners <= 1) return c.json(err('The store needs at least one owner.'), 409);
    db.prepare('UPDATE admins SET role = ? WHERE id = ?').run(b.role, id);
  }
  if (b.password) {
    const problem = passwordProblem(b.password);
    if (problem) return c.json(err(problem), 400);
    db.prepare('UPDATE admins SET password_hash = ? WHERE id = ?').run(hashPassword(String(b.password)), id);
    endAllSessionsFor(id);
  }
  logActivity(c.get('admin').name, 'updated staff member', target.name);
  return c.json({ ok: true });
});
adminApi.delete('/staff/:id', requireOwner, (c) => {
  const id = Number(c.req.param('id'));
  if (id === c.get('admin').id) return c.json(err('You can’t remove your own account.'), 409);
  const target = db.prepare('SELECT name FROM admins WHERE id = ?').get(id) as { name: string } | undefined;
  db.prepare('DELETE FROM admins WHERE id = ?').run(id);
  if (target) logActivity(c.get('admin').name, 'removed staff member', target.name);
  return c.json({ ok: true });
});
