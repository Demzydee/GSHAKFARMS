// SQLite database (Node's built-in driver). One file in DATA_DIR holds everything; back it up by copying the folder.
import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { categories as seedCategories, products as seedProducts } from '../src/data/catalog.ts';
import { defaultContent, defaultCoupons } from '../src/content/defaults.ts';
import type { ContentKey, Coupon, SiteContent } from '../src/content/types.ts';
import type { Category, Product } from '../src/types.ts';

export const DATA_DIR = resolve(process.env.DATA_DIR ?? join(import.meta.dirname, 'data'));
export const MEDIA_DIR = join(DATA_DIR, 'media');
mkdirSync(MEDIA_DIR, { recursive: true });

export const db = new DatabaseSync(process.env.DB_FILE ?? join(DATA_DIR, 'goldenshak.db'));
db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');

db.exec(`
CREATE TABLE IF NOT EXISTS content (key TEXT PRIMARY KEY, data TEXT NOT NULL, updated_at TEXT NOT NULL, updated_by TEXT);
CREATE TABLE IF NOT EXISTS categories (id TEXT PRIMARY KEY, sort INTEGER NOT NULL DEFAULT 0, data TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY, slug TEXT NOT NULL UNIQUE, category_id TEXT NOT NULL, published INTEGER NOT NULL DEFAULT 1,
  sort INTEGER NOT NULL DEFAULT 0, data TEXT NOT NULL, updated_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS coupons (code TEXT PRIMARY KEY, uses INTEGER NOT NULL DEFAULT 0, data TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS media (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, alt TEXT NOT NULL DEFAULT '', width INTEGER, height INTEGER, bytes INTEGER, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS admins (
  id INTEGER PRIMARY KEY, email TEXT NOT NULL UNIQUE COLLATE NOCASE, name TEXT NOT NULL, role TEXT NOT NULL,
  password_hash TEXT NOT NULL, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS admin_sessions (
  token_hash TEXT PRIMARY KEY, admin_id INTEGER NOT NULL REFERENCES admins(id) ON DELETE CASCADE, expires_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS customers (
  id INTEGER PRIMARY KEY, email TEXT NOT NULL UNIQUE COLLATE NOCASE, name TEXT NOT NULL, password_hash TEXT NOT NULL, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS customer_sessions (
  token_hash TEXT PRIMARY KEY, customer_id INTEGER NOT NULL REFERENCES customers(id) ON DELETE CASCADE, expires_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS orders (id TEXT PRIMARY KEY, created_at TEXT NOT NULL, status TEXT NOT NULL, total INTEGER NOT NULL, data TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS enquiries (id TEXT PRIMARY KEY, created_at TEXT NOT NULL, handled INTEGER NOT NULL DEFAULT 0, data TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS subscribers (email TEXT PRIMARY KEY COLLATE NOCASE, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS subscriptions (
  id INTEGER PRIMARY KEY, email TEXT UNIQUE COLLATE NOCASE, phone TEXT UNIQUE, interests TEXT NOT NULL, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS activity (id INTEGER PRIMARY KEY, at TEXT NOT NULL, who TEXT NOT NULL, action TEXT NOT NULL, target TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS password_resets (
  token_hash TEXT PRIMARY KEY, kind TEXT NOT NULL, user_id INTEGER NOT NULL, expires_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS payments (
  reference TEXT PRIMARY KEY, order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE, provider TEXT NOT NULL,
  amount INTEGER NOT NULL, status TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL, raw TEXT);
`);
// Columns added after the first release: add them to databases created before then.
const hasColumn = (table: string, col: string) =>
  (db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[]).some((c) => c.name === col);
if (!hasColumn('orders', 'customer_id')) db.exec('ALTER TABLE orders ADD COLUMN customer_id INTEGER');
db.exec('CREATE INDEX IF NOT EXISTS orders_customer ON orders(customer_id)');
// Email-only newsletter sign-ups from before phone sign-ups existed move into subscriptions (once; re-runs add nothing).
db.exec(`INSERT OR IGNORE INTO subscriptions (email, phone, interests, created_at)
  SELECT email, NULL, 'newsletter', created_at FROM subscribers`);

export const now = () => new Date().toISOString();
const parse = <T>(row: unknown) => JSON.parse((row as { data: string }).data) as T;

/* ---------- Content ---------- */

export function getContent<K extends ContentKey>(key: K): SiteContent[K] {
  const row = db.prepare('SELECT data FROM content WHERE key = ?').get(key);
  return row ? withDefaults(key, parse<SiteContent[K]>(row)) : defaultContent[key];
}
// Content saved before a new setting existed (e.g. settings.payments) gets that setting's default.
function withDefaults<K extends ContentKey>(key: K, stored: SiteContent[K]): SiteContent[K] {
  const def = defaultContent[key];
  if (!def || typeof def !== 'object' || Array.isArray(def)) return stored;
  return { ...def, ...stored };
}
export function getAllContent(): SiteContent {
  const out = { ...defaultContent };
  for (const row of db.prepare('SELECT key, data FROM content').all() as { key: ContentKey; data: string }[]) {
    (out as Record<string, unknown>)[row.key] = withDefaults(row.key, JSON.parse(row.data));
  }
  return out;
}
export function setContent(key: ContentKey, value: unknown, who: string) {
  db.prepare('INSERT INTO content (key, data, updated_at, updated_by) VALUES (?, ?, ?, ?) ON CONFLICT(key) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at, updated_by = excluded.updated_by')
    .run(key, JSON.stringify(value), now(), who);
}
export function contentMeta() {
  return db.prepare('SELECT key, updated_at, updated_by FROM content').all() as { key: string; updated_at: string; updated_by: string }[];
}

/* ---------- Catalogue ---------- */

export type StoredCategory = Category & { visible: boolean };
export type StoredProduct = Product & { published: boolean };

export function listCategories(includeHidden = false): StoredCategory[] {
  const rows = db.prepare('SELECT data FROM categories ORDER BY sort, rowid').all().map((r) => parse<StoredCategory>(r));
  return includeHidden ? rows : rows.filter((c) => c.visible !== false);
}
export function saveCategory(c: StoredCategory, sort?: number) {
  const s = sort ?? ((db.prepare('SELECT MAX(sort) m FROM categories').get() as { m: number | null }).m ?? -1) + 1;
  db.prepare('INSERT INTO categories (id, sort, data) VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE SET data = excluded.data').run(c.id, s, JSON.stringify(c));
}

export function listProducts(includeHidden = false): StoredProduct[] {
  const sql = `SELECT data FROM products ${includeHidden ? '' : 'WHERE published = 1'} ORDER BY sort, rowid`;
  return db.prepare(sql).all().map((r) => parse<StoredProduct>(r));
}
export function getProductBy(field: 'id' | 'slug', value: string): StoredProduct | undefined {
  const row = db.prepare(`SELECT data FROM products WHERE ${field === 'id' ? 'id' : 'slug'} = ?`).get(value);
  return row ? parse<StoredProduct>(row) : undefined;
}
export function saveProduct(p: StoredProduct) {
  const sort = ((db.prepare('SELECT MAX(sort) m FROM products').get() as { m: number | null }).m ?? -1) + 1;
  db.prepare(`INSERT INTO products (id, slug, category_id, published, sort, data, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET slug = excluded.slug, category_id = excluded.category_id, published = excluded.published,
    data = excluded.data, updated_at = excluded.updated_at`)
    .run(p.id, p.slug, p.categoryId, p.published ? 1 : 0, sort, JSON.stringify(p), now());
}

/* ---------- Coupons ---------- */

export function listCoupons(): Coupon[] {
  return (db.prepare('SELECT data, uses FROM coupons ORDER BY code').all() as { data: string; uses: number }[])
    .map((r) => ({ ...JSON.parse(r.data), uses: r.uses }));
}
export function getCoupon(code: string): Coupon | undefined {
  const r = db.prepare('SELECT data, uses FROM coupons WHERE code = ? COLLATE NOCASE').get(code) as { data: string; uses: number } | undefined;
  return r ? { ...JSON.parse(r.data), uses: r.uses } : undefined;
}
export function saveCoupon(c: Coupon) {
  const { uses: _uses, ...data } = c;
  db.prepare('INSERT INTO coupons (code, data) VALUES (?, ?) ON CONFLICT(code) DO UPDATE SET data = excluded.data').run(c.code, JSON.stringify(data));
}

/* ---------- Activity log ---------- */

export function logActivity(who: string, action: string, target: string) {
  db.prepare('INSERT INTO activity (at, who, action, target) VALUES (?, ?, ?, ?)').run(now(), who, action, target);
}

/* ---------- First run: copy the starting catalogue and content in ---------- */

export function seedIfEmpty() {
  const has = (t: string) => (db.prepare(`SELECT COUNT(*) n FROM ${t}`).get() as { n: number }).n > 0;
  db.exec('BEGIN');
  try {
    if (!has('categories')) seedCategories.forEach((c, i) => saveCategory({ ...c, visible: true }, i));
    if (!has('products')) seedProducts.forEach((p) => saveProduct({ ...p, published: true }));
    if (!has('coupons')) defaultCoupons.forEach(saveCoupon);
    // Categories became two-level (Fresh Farm Produce and Farm Supplies, with subcategories). Once, for a database
    // made before that: add the new categories and put the starting ones under their group. Products stay put.
    const stored = listCategories(true);
    if (!stored.some((c) => c.parentId) && !stored.some((c) => c.id === 'fresh-produce')) {
      for (const seed of seedCategories) {
        const cur = stored.find((c) => c.id === seed.id);
        if (!cur) saveCategory({ ...seed, visible: true });
        else if (seed.parentId) saveCategory({ ...cur, parentId: seed.parentId });
      }
      const order = seedCategories.map((c) => c.id);
      const rank = (id: string) => (order.includes(id) ? order.indexOf(id) : order.length);
      listCategories(true).map((c) => c.id).sort((a, b) => rank(a) - rank(b))
        .forEach((id, i) => db.prepare('UPDATE categories SET sort = ? WHERE id = ?').run(i, id));
    }
    // The sand and cream tints were retired from the design system: move existing categories to their replacements.
    for (const [from, to] of [['sand', 'orange'], ['cream', 'coral'], ['yellow', 'teal']]) {
      db.prepare("UPDATE categories SET data = json_set(data, '$.tint', ?) WHERE json_extract(data, '$.tint') = ?").run(to, from);
    }
    // Yellow and gold were retired too: move saved hero slides off the old gold styles.
    db.prepare(`UPDATE content SET data = replace(replace(data, '"style":"maroon-gold"', '"style":"maroon-coral"'), '"style":"gold"', '"style":"coral"') WHERE key = 'home'`).run();
    // Icon artwork was retired from the home page: give photo-less hero slides and the deal card real photos.
    const home = db.prepare("SELECT data FROM content WHERE key = 'home'").get() as { data: string } | undefined;
    if (home) {
      const h = JSON.parse(home.data);
      let changed = false;
      for (const slide of h.slides ?? []) {
        if (!slide.photo) {
          const def = defaultContent.home.slides.find((d) => d.title === slide.title);
          Object.assign(slide, def ? { photo: def.photo, photoAlt: def.photoAlt, style: def.style } : { photo: 'farm/net-wide', photoAlt: 'Pepper plants under shade net on the Goldenshak farm' });
          changed = true;
        }
        if ('icons' in slide) { delete slide.icons; changed = true; }
      }
      if (h.deal && !h.deal.photos?.length) { h.deal.photos = defaultContent.home.deal.photos; delete h.deal.icons; changed = true; }
      if (changed) db.prepare("UPDATE content SET data = ? WHERE key = 'home'").run(JSON.stringify(h));
    }
    // Version 1 added the "Others" groceries and "Box Deals & Hampers" categories, a Best Sellers row and a Box Deals row.
    // Once, for a database made before that: add whatever is missing, so items staff delete later stay deleted.
    const version = (db.prepare('PRAGMA user_version').get() as { user_version: number }).user_version;
    if (version < 1) {
      const NEW_GROUPS = ['others', 'hampers'];
      const isNew = (id: string | undefined) => !!id && (NEW_GROUPS.includes(id) || NEW_GROUPS.includes(seedCategories.find((c) => c.id === id)?.parentId ?? ''));
      const haveCats = new Set(listCategories(true).map((c) => c.id));
      for (const c of seedCategories) if (isNew(c.id) && !haveCats.has(c.id)) saveCategory({ ...c, visible: true });
      const haveProducts = listProducts(true);
      for (const p of seedProducts) {
        if (!isNew(p.categoryId) || haveProducts.some((x) => x.id === p.id || x.slug === p.slug)) continue;
        saveProduct({ ...p, published: true });
      }
      // The Family Food Box moves to the hampers from where it started (Vegetables or Starter Kits), if staff haven't moved it since.
      const box = haveProducts.find((x) => x.slug === 'family-food-box');
      if (box && ['vegetables', 'kits'].includes(box.categoryId)) saveProduct({ ...box, categoryId: 'hampers', tags: [...new Set([...box.tags, 'hamper'])] });
      const homeRow = db.prepare("SELECT data FROM content WHERE key = 'home'").get() as { data: string } | undefined;
      if (homeRow) {
        const h = JSON.parse(homeRow.data) as SiteContent['home'];
        const add = defaultContent.home.sections.filter((s) => ['bestsellers', 'hampers'].includes(s.id) && !h.sections.some((x) => x.id === s.id));
        // After the product grid (or the category cards if there is no grid).
        const grid = h.sections.findIndex((s) => s.kind === 'productGrid');
        const at = (grid >= 0 ? grid : h.sections.findIndex((s) => s.kind === 'categories')) + 1;
        h.sections.splice(at, 0, ...add);
        db.prepare("UPDATE content SET data = ? WHERE key = 'home'").run(JSON.stringify(h));
      }
      const headerRow = db.prepare("SELECT data FROM content WHERE key = 'header'").get() as { data: string } | undefined;
      if (headerRow) {
        const hd = JSON.parse(headerRow.data) as SiteContent['header'];
        for (const l of defaultContent.header.links) if (/category=(others|hampers)$/.test(l.to) && !hd.links.some((x) => x.to === l.to)) hd.links.push(l);
        db.prepare("UPDATE content SET data = ? WHERE key = 'header'").run(JSON.stringify(hd));
      }
      db.exec('PRAGMA user_version = 1');
    }
    // Version 2 moved the Best Sellers and Box Deals rows below the product grid. Once: move them if they still sit
    // where version 1 put them (before the grid). A row staff have moved somewhere else stays put.
    if (version < 2) {
      const homeRow = db.prepare("SELECT data FROM content WHERE key = 'home'").get() as { data: string } | undefined;
      if (homeRow) {
        const h = JSON.parse(homeRow.data) as SiteContent['home'];
        const grid = h.sections.findIndex((s) => s.kind === 'productGrid');
        const rows = h.sections.filter((s, i) => ['bestsellers', 'hampers'].includes(s.id) && i < grid);
        if (rows.length) {
          const rest = h.sections.filter((s) => !rows.includes(s));
          rest.splice(rest.findIndex((s) => s.kind === 'productGrid') + 1, 0, ...rows);
          h.sections = rest;
          db.prepare("UPDATE content SET data = ? WHERE key = 'home'").run(JSON.stringify(h));
        }
      }
      db.exec('PRAGMA user_version = 2');
    }
    // Version 3 lists Box Deals & Hampers before Others (category order and header links). Once, only if the two are
    // still in the order version 1 put them.
    if (version < 3) {
      const sortOf = (id: string) => (db.prepare('SELECT sort FROM categories WHERE id = ?').get(id) as { sort: number } | undefined)?.sort;
      const o = sortOf('others'), h = sortOf('hampers');
      if (o !== undefined && h !== undefined && o < h) {
        db.prepare('UPDATE categories SET sort = ? WHERE id = ?').run(h, 'others');
        db.prepare('UPDATE categories SET sort = ? WHERE id = ?').run(o, 'hampers');
      }
      const headerRow = db.prepare("SELECT data FROM content WHERE key = 'header'").get() as { data: string } | undefined;
      if (headerRow) {
        const hd = JSON.parse(headerRow.data) as SiteContent['header'];
        const oi = hd.links.findIndex((l) => l.to === '/shop?category=others'), hi = hd.links.findIndex((l) => l.to === '/shop?category=hampers');
        if (oi >= 0 && hi >= 0 && oi < hi) {
          [hd.links[oi], hd.links[hi]] = [hd.links[hi], hd.links[oi]];
          db.prepare("UPDATE content SET data = ? WHERE key = 'header'").run(JSON.stringify(hd));
        }
      }
      db.exec('PRAGMA user_version = 3');
    }
    // Version 4 reshaped the subcategories: Frozen Foods under Fresh Farm Produce (fish, meat, poultry and eggs), Farm
    // Supplies down to seeds, fertilizers and tools, and new Others groups (toiletries, cleaning agents and more).
    // Once: add the new groups and products, move products out of the retired groups, then remove those groups.
    if (version < 4) {
      const NEW_CATS = ['frozen-foods', 'toiletries', 'cleaning-agents', 'condiments-canned', 'spices-ingredients', 'confectioneries', 'cereals', 'household-kitchen'];
      const RETIRED: Record<string, string> = {
        'poultry-eggs': 'frozen-foods', 'meat-livestock': 'frozen-foods', fish: 'frozen-foods',
        feeds: 'farm-supplies', livestock: 'farm-supplies', kits: 'farm-supplies',
        'oils-spreads': 'spices-ingredients', 'cooking-essentials': 'spices-ingredients', 'drinks-breakfast': 'others',
      };
      const BY_SLUG: Record<string, string> = { 'blue-band-spread-for-bread': 'condiments-canned', 'gino-tomato-paste': 'condiments-canned', 'quaker-oats': 'cereals' };
      const cats = listCategories(true);
      const has = (id: string) => cats.some((c) => c.id === id);
      for (const c of seedCategories) if (NEW_CATS.includes(c.id) && !has(c.id) && has(c.parentId ?? '')) saveCategory({ ...c, visible: true });
      // Renames, only where staff kept the old name.
      const renames: [string, string, string][] = [['seeds', 'Seeds & Seedlings', 'Seeds & Planting Materials'], ['fertilizers', 'Fertilizers', 'Fertilizers & Agrochemicals']];
      for (const [id, from, to] of renames) {
        const c = cats.find((x) => x.id === id);
        if (c && c.name === from) saveCategory({ ...c, name: to, blurb: seedCategories.find((s) => s.id === id)?.blurb ?? c.blurb });
      }
      const afterAdd = new Set(listCategories(true).map((c) => c.id));
      const haveProducts = listProducts(true);
      for (const p of haveProducts) {
        const to = BY_SLUG[p.slug] && RETIRED[p.categoryId] ? BY_SLUG[p.slug] : RETIRED[p.categoryId];
        if (to && afterAdd.has(to)) saveProduct({ ...p, categoryId: to });
      }
      // New products for the new groups (by id or slug, so ones staff already made are left alone).
      for (const p of seedProducts) {
        if (!NEW_CATS.includes(p.categoryId) || !afterAdd.has(p.categoryId)) continue;
        if (haveProducts.some((x) => x.id === p.id || x.slug === p.slug)) continue;
        saveProduct({ ...p, published: true });
      }
      // Remove the retired groups once nothing is left in them (and no staff subcategory hangs under them).
      for (const id of Object.keys(RETIRED)) {
        const used = listProducts(true).some((p) => p.categoryId === id) || listCategories(true).some((c) => c.parentId === id);
        if (!used) db.prepare('DELETE FROM categories WHERE id = ?').run(id);
      }
      // Put the new groups in menu order; categories staff added keep their place relative to each other at the end.
      const order = seedCategories.map((c) => c.id);
      const rank = (id: string) => (order.includes(id) ? order.indexOf(id) : order.length);
      listCategories(true).map((c) => c.id).sort((a, b) => rank(a) - rank(b))
        .forEach((id, i) => db.prepare('UPDATE categories SET sort = ? WHERE id = ?').run(i, id));
      db.exec('PRAGMA user_version = 4');
    }
    // Version 5 moved the updates sign-up (newsletter) to the bottom of the home page, just above the footer. Once: move
    // it to the end if it still sits right after the category cards, where it used to be. A sign-up staff moved stays put.
    if (version < 5) {
      const homeRow = db.prepare("SELECT data FROM content WHERE key = 'home'").get() as { data: string } | undefined;
      if (homeRow) {
        const h = JSON.parse(homeRow.data) as SiteContent['home'];
        const ni = h.sections.findIndex((s) => s.kind === 'newsletter');
        if (ni > 0 && h.sections[ni - 1].kind === 'categories') {
          const [news] = h.sections.splice(ni, 1);
          h.sections.push(news);
          db.prepare("UPDATE content SET data = ? WHERE key = 'home'").run(JSON.stringify(h));
        }
      }
      db.exec('PRAGMA user_version = 5');
    }
    // Version 6 added Partner Brands, a main category for branded food and drink, next to Others (now toiletries,
    // cleaning and kitchen items). Once: add it and Beverages & Dairy, move the food groups under it where they still
    // sit under Others, move milk, Milo and tea into Beverages & Dairy, and add the header link.
    if (version < 6) {
      const FOOD = ['pasta-noodles', 'condiments-canned', 'spices-ingredients', 'confectioneries', 'cereals'];
      const BEVERAGES = ['peak-full-cream-milk-powder', 'milo-chocolate-malt-drink', 'lipton-yellow-label-tea'];
      const cats = listCategories(true);
      if (cats.some((c) => c.id === 'others') && !cats.some((c) => c.id === 'partner-brands')) {
        const seed = (id: string) => seedCategories.find((c) => c.id === id)!;
        saveCategory({ ...seed('partner-brands'), visible: true });
        saveCategory({ ...seed('beverages-dairy'), visible: true });
        for (const c of cats) if (FOOD.includes(c.id) && c.parentId === 'others') saveCategory({ ...c, parentId: 'partner-brands' });
        const others = cats.find((c) => c.id === 'others')!;
        if (others.blurb === 'groceries, toiletries, cleaning and kitchen items…') saveCategory({ ...others, blurb: seed('others').blurb });
        for (const p of listProducts(true)) if (BEVERAGES.includes(p.slug) && p.categoryId === 'others') saveProduct({ ...p, categoryId: 'beverages-dairy' });
        // Partner Brands sits just before Others; Beverages & Dairy after Pasta & Noodles.
        const order = seedCategories.map((c) => c.id);
        const rank = (id: string) => (order.includes(id) ? order.indexOf(id) : order.length);
        listCategories(true).map((c) => c.id).sort((a, b) => rank(a) - rank(b))
          .forEach((id, i) => db.prepare('UPDATE categories SET sort = ? WHERE id = ?').run(i, id));
      }
      const headerRow = db.prepare("SELECT data FROM content WHERE key = 'header'").get() as { data: string } | undefined;
      if (headerRow) {
        const hd = JSON.parse(headerRow.data) as SiteContent['header'];
        const link = defaultContent.header.links.find((l) => l.to === '/shop?category=partner-brands')!;
        if (!hd.links.some((l) => l.to === link.to)) {
          const oi = hd.links.findIndex((l) => l.to === '/shop?category=others');
          hd.links.splice(oi >= 0 ? oi : hd.links.length, 0, link);
          db.prepare("UPDATE content SET data = ? WHERE key = 'header'").run(JSON.stringify(hd));
        }
      }
      db.exec('PRAGMA user_version = 6');
    }
    // Version 7 brought back Poultry & Eggs, Meat and Fish (under Fresh Farm Produce) in place of Frozen Foods, as they
    // were before version 4. Once: add the three, move the starting products back into them (only where they still sit
    // in Frozen Foods), move any other Frozen Foods products up to Fresh Farm Produce, and remove Frozen Foods once empty.
    if (version < 7) {
      const NEW_CATS = ['poultry-eggs', 'meat-livestock', 'fish'];
      const OLD = ['frozen-foods', 'poultry-eggs', 'meat-livestock', 'fish'];
      const BY_SLUG: Record<string, string> = {
        'farm-eggs': 'poultry-eggs', 'broiler-chicken-dressed': 'poultry-eggs', 'goat-meat': 'meat-livestock', 'beef-boneless': 'meat-livestock',
        'smoked-catfish': 'fish', 'fresh-tilapia': 'fish',
      };
      const cats = listCategories(true);
      if (cats.some((c) => c.id === 'fresh-produce')) {
        for (const id of NEW_CATS) {
          const seed = seedCategories.find((c) => c.id === id)!;
          const cur = cats.find((c) => c.id === id);
          saveCategory(cur ? { ...cur, name: seed.name, blurb: seed.blurb, icon: seed.icon, tint: seed.tint, image: seed.image, parentId: seed.parentId } : { ...seed, visible: true });
        }
        const fp = cats.find((c) => c.id === 'fresh-produce')!;
        if (fp.blurb === 'grains, peppers, vegetables, fruits, frozen foods…') saveCategory({ ...fp, blurb: seedCategories.find((c) => c.id === 'fresh-produce')!.blurb });
        for (const p of listProducts(true)) {
          const to = BY_SLUG[p.slug];
          if (to && OLD.includes(p.categoryId) && p.categoryId !== to) saveProduct({ ...p, categoryId: to });
          else if (!to && p.categoryId === 'frozen-foods') saveProduct({ ...p, categoryId: 'fresh-produce' });
        }
        const used = listProducts(true).some((p) => p.categoryId === 'frozen-foods') || listCategories(true).some((c) => c.parentId === 'frozen-foods');
        if (!used) db.prepare('DELETE FROM categories WHERE id = ?').run('frozen-foods');
        const order = seedCategories.map((c) => c.id);
        const rank = (id: string) => (order.includes(id) ? order.indexOf(id) : order.length);
        listCategories(true).map((c) => c.id).sort((a, b) => rank(a) - rank(b))
          .forEach((id, i) => db.prepare('UPDATE categories SET sort = ? WHERE id = ?').run(i, id));
      }
      db.exec('PRAGMA user_version = 7');
    }
    // Version 8 moved the food and drink groups from Partner Brands to Others; Partner Brands stays as a main category
    // with no subcategories. Once: move the ones still under Partner Brands, and list them after the Others groups.
    if (version < 8) {
      const MOVED = ['pasta-noodles', 'beverages-dairy', 'condiments-canned', 'spices-ingredients', 'confectioneries', 'cereals'];
      const cats = listCategories(true);
      const move = cats.filter((c) => MOVED.includes(c.id) && c.parentId === 'partner-brands');
      if (move.length && cats.some((c) => c.id === 'others' && !c.parentId)) {
        for (const c of move) saveCategory({ ...c, parentId: 'others' });
        // New short descriptions, only where staff kept the old ones.
        const OLD_BLURBS: Record<string, string> = {
          'partner-brands': 'pasta, noodles, drinks, canned foods, cereals…', others: 'toiletries, cleaning and kitchen items…',
        };
        for (const c of cats) if (OLD_BLURBS[c.id] === c.blurb) saveCategory({ ...c, blurb: seedCategories.find((s) => s.id === c.id)!.blurb });
        const ids = listCategories(true).map((c) => c.id);
        const moved = MOVED.filter((id) => move.some((c) => c.id === id));
        [...ids.filter((id) => !moved.includes(id)), ...moved]
          .forEach((id, i) => db.prepare('UPDATE categories SET sort = ? WHERE id = ?').run(i, id));
      }
      db.exec('PRAGMA user_version = 8');
    }
    db.exec('COMMIT');
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
}
