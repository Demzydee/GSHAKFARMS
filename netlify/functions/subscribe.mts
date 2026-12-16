// Saves sign-ups for updates (slaughtering days, newsletter) on the Netlify site, which has no Goldenshak server.
// Netlify deploys this file on its own (functions in netlify/functions need no setting) and the shop posts to
// /.netlify/functions/subscribe. Sign-ups are kept in Netlify Blobs, also with no setting to switch on. To see them:
// Netlify › the project › Data & Storage › Blobs › store "subscribers":
//   - subscribers.csv          the whole list, opens in Excel or Google Sheets (Download)
//   - email/<address>, phone/<number>   one entry per person, so the names show at a glance
//   - list.json, pending/…     working copies used to keep the CSV right; leave them be
// Deploy previews and branch deploys write to "subscribers-preview" instead, so tests never mix with real sign-ups.
import { getStore } from '@netlify/blobs';

type Store = ReturnType<typeof getStore>;
type Interest = 'slaughter' | 'newsletter';
export interface Signup { via: 'email' | 'phone'; contact: string; interests: Interest[]; subscribedAt: string; updatedAt: string }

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
export function toCsv(list: Signup[]) {
  const rows = list.map((s) => [
    s.via === 'phone' ? `="${s.contact}"` : cell(/^[=+\-@]/.test(s.contact) ? `'${s.contact}` : s.contact),
    cell(s.via === 'phone' ? 'Phone' : 'Email'),
    cell(s.interests.map((i) => LABELS[i]).join(', ')),
    cell(s.subscribedAt.slice(0, 16).replace('T', ' ')),
    cell(s.updatedAt.slice(0, 16).replace('T', ' ')),
  ].join(','));
  return '﻿' + ['Email or phone,Type,Updates,Subscribed (UTC),Last changed (UTC)', ...rows].join('\r\n') + '\r\n';
}

const personKey = (s: Pick<Signup, 'via' | 'contact'>) => `${s.via}/${s.contact}`;
const backoff = (attempt: number) => sleep(Math.min(30 * 2 ** attempt, 400) + Math.random() * 80);

/**
 * Saves a sign-up. The person's own entry (email/… or phone/…) is written first, so a sign-up that gets this far is
 * never lost. It is also queued under pending/…, and the shared list plus subscribers.csv are then brought up to date
 * from everything queued. Writes to the list only succeed if nobody changed it since it was read (ETag), so sign-ups
 * at the same moment can't overwrite each other: one request folds in everyone's queued entries, the rest see theirs
 * done. Anything still queued after the retries is folded in by the next sign-up.
 */
export async function saveSignup(store: Store, s: Signup) {
  const prev = (await store.get(personKey(s), { type: 'json', consistency: 'strong' })) as Signup | null;
  const entry: Signup = prev ? { ...prev, interests: s.interests, updatedAt: s.updatedAt } : s;
  await store.setJSON(personKey(s), entry);
  await store.setJSON(`pending/${personKey(s)}`, entry);
  await updateList(store, `pending/${personKey(s)}`).catch((err) => console.error('subscribers list update failed', err));
  return entry;
}

async function updateList(store: Store, mine: string) {
  for (let attempt = 0; attempt < 12; attempt++) {
    const { blobs } = await store.list({ prefix: 'pending/' });
    if (!blobs.some((b) => b.key === mine)) return; // someone else already folded it in
    const queued = (await Promise.all(blobs.map((b) => store.get(b.key, { type: 'json', consistency: 'strong' })))) as (Signup | null)[];
    const cur = await store.getWithMetadata('list.json', { type: 'json', consistency: 'strong' });
    const list = ((cur?.data as Signup[] | undefined) ?? []).slice();
    for (const q of queued) {
      if (!q) continue;
      const i = list.findIndex((x) => x.via === q.via && x.contact === q.contact);
      if (i >= 0) list[i] = q;
      else if (list.length < MAX_SUBSCRIBERS) list.push(q);
    }
    const version = Number(cur?.metadata?.version ?? 0) + 1;
    const res = cur?.etag
      ? await store.setJSON('list.json', list, { metadata: { version }, onlyIfMatch: cur.etag })
      : await store.setJSON('list.json', list, { metadata: { version }, onlyIfNew: true });
    if (res.modified) {
      await Promise.all(blobs.map((b) => store.delete(b.key)));
      await writeCsv(store, list, version);
      return;
    }
    await backoff(attempt);
  }
}

// subscribers.csv only ever moves forward: an older list never overwrites a newer one.
async function writeCsv(store: Store, list: Signup[], version: number) {
  for (let attempt = 0; attempt < 12; attempt++) {
    const meta = await store.getMetadata('subscribers.csv', { consistency: 'strong' });
    if (meta && Number(meta.metadata?.version ?? 0) >= version) return;
    const res = meta?.etag
      ? await store.set('subscribers.csv', toCsv(list), { metadata: { version }, onlyIfMatch: meta.etag })
      : await store.set('subscribers.csv', toCsv(list), { metadata: { version }, onlyIfNew: true });
    if (res.modified) return;
    await backoff(attempt);
  }
}

export const storeName = (deployContext: string | undefined) => (deployContext === 'production' ? 'subscribers' : 'subscribers-preview');

export default async (req: Request, context?: { deploy?: { context?: string } }) => {
  const store = getStore({ name: storeName(context?.deploy?.context), consistency: 'strong' });
  if (req.method === 'GET') {
    // Health check: proves the function is live and can reach its storage. Shows no sign-ups.
    await store.get('list.json', { type: 'text' });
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
};
