// Saves sign-ups for updates (slaughtering days, newsletter) on the Vercel site, which has no Goldenshak server.
// It is the Vercel twin of netlify/functions/subscribe.mts: Vercel deploys every file in api/ as a function on its own,
// and the shop posts to /api/subscribe (VITE_SIGNUPS_URL, set by `npm run build:vercel`).
// Sign-ups are kept in a private Vercel Blob store. One-time setup: Vercel › the project › Storage › Create › Blob
// (private) › Connect to the project. To see them: Vercel › Storage › the Blob store › Browser › folder "subscribers":
//   - subscribers.csv          the whole list, opens in Excel or Google Sheets (Download)
//   - email/<address>, phone/<number>   one entry per person, so the names show at a glance
//   - list.json, pending/…     working copies used to keep the CSV right; leave them be
// Preview deployments write to the folder "subscribers-preview" instead, so tests never mix with real sign-ups.
// This file is self-contained on purpose (no imports from the rest of the repo) so Vercel can deploy it as-is.
import { get, head, list, put, del, BlobPreconditionFailedError, BlobNotFoundError } from '@vercel/blob';

type Interest = 'slaughter' | 'newsletter';
export interface Signup { via: 'email' | 'phone'; contact: string; interests: Interest[]; subscribedAt: string; updatedAt: string }
interface SavedList { version: number; list: Signup[] }

/** The few storage calls the sign-up logic needs. `write` returns false when the ETag check fails (someone else wrote first). */
export interface Store {
  read<T>(key: string): Promise<{ data: T; etag: string } | null>;
  etag(key: string): Promise<string | null>;
  write(key: string, body: string, check?: { ifMatch: string } | { ifNew: true }): Promise<boolean>;
  keys(prefix: string): Promise<string[]>;
  remove(key: string): Promise<void>;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^\+?\d{10,15}$/;
const INTERESTS: Interest[] = ['slaughter', 'newsletter'];
const LABELS: Record<Interest, string> = { slaughter: 'Slaughtering days', newsletter: 'Newsletter' };
const MAX_SUBSCRIBERS = 50_000;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

/** Checks and tidies what the shop sent. Returns the sign-up, or an error message for the shopper. */
export function parseSignup(body: Record<string, unknown>, at = new Date().toISOString()): Signup | string {
  const email = str(body.email, 200).toLowerCase();
  const phone = str(body.phone, 40).replace(/[\s().-]/g, '');
  const picked = Array.isArray(body.interests) ? INTERESTS.filter((i) => (body.interests as unknown[]).includes(i)) : [];
  const interests = picked.length ? picked : INTERESTS;
  if (phone && !email) {
    if (!PHONE.test(phone)) return 'Enter a valid phone number.';
    return { via: 'phone', contact: phone, interests, subscribedAt: at, updatedAt: at };
  }
  if (!EMAIL.test(email)) return 'Enter a valid email address.';
  return { via: 'email', contact: email, interests, subscribedAt: at, updatedAt: at };
}

// Spreadsheet-safe cell: phone numbers keep their leading 0 or + in Excel, and nothing is read as a formula.
const cell = (v: string) => `"${v.replace(/"/g, '""')}"`;
export function toCsv(rows: Signup[]) {
  const lines = rows.map((s) => [
    s.via === 'phone' ? `="${s.contact}"` : cell(/^[=+\-@]/.test(s.contact) ? `'${s.contact}` : s.contact),
    cell(s.via === 'phone' ? 'Phone' : 'Email'),
    cell(s.interests.map((i) => LABELS[i]).join(', ')),
    cell(s.subscribedAt.slice(0, 16).replace('T', ' ')),
    cell(s.updatedAt.slice(0, 16).replace('T', ' ')),
  ].join(','));
  return '\uFEFF' + ['Email or phone,Type,Updates,Subscribed (UTC),Last changed (UTC)', ...lines].join('\r\n') + '\r\n';
}

const personKey = (s: Pick<Signup, 'via' | 'contact'>) => `${s.via}/${encodeURIComponent(s.contact)}`;
const backoff = (attempt: number) => sleep(Math.min(30 * 2 ** attempt, 400) + Math.random() * 80);

/**
 * Saves a sign-up, the same way as the Netlify function. The person's own entry (email/… or phone/…) is written first,
 * so a sign-up that gets this far is never lost. It is also queued under pending/…, and the shared list plus
 * subscribers.csv are then brought up to date from everything queued. Writes to the list only succeed if nobody changed
 * it since it was read (ETag), so sign-ups at the same moment can't overwrite each other.
 */
export async function saveSignup(store: Store, s: Signup) {
  const prev = await store.read<Signup>(personKey(s));
  const entry: Signup = prev ? { ...prev.data, interests: s.interests, updatedAt: s.updatedAt } : s;
  await store.write(personKey(s), JSON.stringify(entry));
  await store.write(`pending/${personKey(s)}`, JSON.stringify(entry));
  await updateList(store, `pending/${personKey(s)}`).catch((err) => console.error('subscribers list update failed', err));
  return entry;
}

async function updateList(store: Store, mine: string) {
  for (let attempt = 0; attempt < 12; attempt++) {
    const queuedKeys = await store.keys('pending/');
    if (!queuedKeys.includes(mine)) return; // someone else already folded it in
    const queued = await Promise.all(queuedKeys.map((k) => store.read<Signup>(k)));
    const cur = await store.read<SavedList>('list.json');
    const rows = (cur?.data.list ?? []).slice();
    for (const q of queued) {
      if (!q) continue;
      const i = rows.findIndex((x) => x.via === q.data.via && x.contact === q.data.contact);
      if (i >= 0) rows[i] = q.data;
      else if (rows.length < MAX_SUBSCRIBERS) rows.push(q.data);
    }
    const version = (cur?.data.version ?? 0) + 1;
    const saved = await store.write('list.json', JSON.stringify({ version, list: rows }), cur ? { ifMatch: cur.etag } : { ifNew: true });
    if (saved) {
      await Promise.all(queuedKeys.map((k) => store.remove(k)));
      await writeCsv(store, rows, version);
      return;
    }
    await backoff(attempt);
  }
}

// subscribers.csv only ever moves forward: once a newer list exists, its writer owns the CSV and an older one stops.
async function writeCsv(store: Store, rows: Signup[], version: number) {
  for (let attempt = 0; attempt < 12; attempt++) {
    const csvTag = await store.etag('subscribers.csv');
    const latest = await store.read<SavedList>('list.json');
    if (latest && latest.data.version > version) return;
    if (await store.write('subscribers.csv', toCsv(rows), csvTag ? { ifMatch: csvTag } : { ifNew: true })) return;
    await backoff(attempt);
  }
}

/** Private Vercel Blob storage under one folder. Credentials come from connecting the store to the Vercel project. */
export function blobStore(folder: string): Store {
  const path = (key: string) => `${folder}/${key}`;
  const exists = (key: string) => head(path(key)).then(() => true, (e) => (e instanceof BlobNotFoundError ? false : Promise.reject(e)));
  return {
    async read<T>(key: string) {
      const res = await get(path(key), { access: 'private', useCache: false });
      if (!res || !res.stream) return null;
      return { data: JSON.parse(await new Response(res.stream).text()) as T, etag: res.blob.etag };
    },
    async etag(key) {
      return head(path(key)).then((h) => h.etag, (e) => (e instanceof BlobNotFoundError ? null : Promise.reject(e)));
    },
    async write(key, body, check) {
      const contentType = key.endsWith('.csv') ? 'text/csv; charset=utf-8' : 'application/json';
      try {
        await put(path(key), body, {
          access: 'private', contentType, addRandomSuffix: false, cacheControlMaxAge: 60,
          allowOverwrite: !(check && 'ifNew' in check),
          ...(check && 'ifMatch' in check ? { ifMatch: check.ifMatch } : {}),
        });
        return true;
      } catch (e) {
        if (e instanceof BlobPreconditionFailedError) return false;
        // A create-only write fails when the file appeared in the meantime: that is a lost race, not an error.
        if (check && 'ifNew' in check && (await exists(key))) return false;
        throw e;
      }
    },
    async keys(prefix) {
      const out: string[] = [];
      let cursor: string | undefined;
      do {
        const page = await list({ prefix: path(prefix), cursor, limit: 1000 });
        out.push(...page.blobs.map((b) => b.pathname.slice(folder.length + 1)));
        cursor = page.hasMore ? page.cursor : undefined;
      } while (cursor);
      return out;
    },
    async remove(key) {
      await del(path(key));
    },
  };
}

export const folderName = (vercelEnv: string | undefined) => (vercelEnv === 'production' ? 'subscribers' : 'subscribers-preview');

/** The request handler, with the storage passed in so it can be tested without Vercel. */
export async function handle(req: Request, store: Store): Promise<Response> {
  if (req.method === 'GET') {
    // Health check: proves the function is live and can reach its storage. Shows no sign-ups.
    await store.etag('list.json');
    return json({ ok: true });
  }
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
  const text = await req.text();
  if (text.length > 4000) return json({ error: 'Too much data.' }, 413);
  let body: Record<string, unknown>;
  try {
    body = JSON.parse(text);
  } catch {
    return json({ error: 'Please try again.' }, 400);
  }
  if (!body || typeof body !== 'object') return json({ error: 'Please try again.' }, 400);
  const s = parseSignup(body);
  if (typeof s === 'string') return json({ error: s }, 400);
  try {
    await saveSignup(store, s);
  } catch (err) {
    console.error('subscribe failed', err);
    return json({ error: 'Sorry, we couldn’t save that just now. Please try again.' }, 503);
  }
  return json({ ok: true });
}

const live = () => blobStore(folderName(process.env.VERCEL_ENV));

export async function GET(req: Request) {
  try {
    return await handle(req, live());
  } catch (err) {
    console.error('subscribe health check failed (is a Blob store connected to this project?)', err);
    return json({ ok: false, error: 'Sign-up storage is not reachable.' }, 503);
  }
}

export async function POST(req: Request) {
  return handle(req, live());
}
