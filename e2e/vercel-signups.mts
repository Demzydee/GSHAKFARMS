// Checks the Vercel sign-up function (api/subscribe.ts) against an in-memory copy of Vercel Blob (with the same ETag
// rules), then clicks through the Vercel build of the shop (VITE_MOCK + VITE_SIGNUPS_URL) with the function behind it.
//   npm run build:vercel && npx tsx e2e/vercel-signups.mts
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { handle, folderName, type Signup, type Store } from '../api/subscribe.ts';

let failed = 0;
const ok = (cond: unknown, what: string) => { console.log(`${cond ? 'PASS' : 'FAIL'}  ${what}`); if (!cond) failed++; };

// In-memory Vercel Blob: every write gets a new ETag; ifMatch / create-only writes fail when the file changed.
const files = new Map<string, { body: string; etag: string }>();
let n = 0;
const tick = () => new Promise((r) => setTimeout(r, Math.random() * 5));
function memStore(folder: string): Store {
  const p = (k: string) => `${folder}/${k}`;
  return {
    async read(k) { await tick(); const f = files.get(p(k)); return f ? { data: JSON.parse(f.body), etag: f.etag } : null; },
    async etag(k) { await tick(); return files.get(p(k))?.etag ?? null; },
    async write(k, body, check) {
      await tick();
      const f = files.get(p(k));
      if (check && 'ifNew' in check && f) return false;
      if (check && 'ifMatch' in check && f?.etag !== check.ifMatch) return false;
      files.set(p(k), { body, etag: `e${++n}` });
      return true;
    },
    async keys(prefix) { await tick(); return [...files.keys()].filter((k) => k.startsWith(p(prefix))).map((k) => k.slice(folder.length + 1)); },
    async remove(k) { await tick(); files.delete(p(k)); },
  };
}
const live = memStore(folderName('production'));
const preview = memStore(folderName('preview'));
const post = (body: unknown, store = live) => handle(new Request('http://x/api/subscribe', { method: 'POST', body: JSON.stringify(body) }), store);
const list = async () => ((await live.read<{ list: Signup[] }>('list.json'))?.data.list ?? []);
const csvText = () => files.get('subscribers/subscribers.csv')?.body ?? '';

ok((await handle(new Request('http://x', { method: 'GET' }), live)).status === 200, 'health check answers');
ok((await handle(new Request('http://x', { method: 'PUT' }), live)).status === 405, 'other methods refused');
ok((await post({ email: 'not-an-email' })).status === 400, 'bad email refused');
ok((await post({ phone: '12' })).status === 400, 'bad phone refused');
ok((await handle(new Request('http://x', { method: 'POST', body: '{oops' }), live)).status === 400, 'broken body refused');
ok((await post({ email: 'Ada@Example.com', interests: ['slaughter', 'newsletter'] })).status === 200, 'email sign-up saved');
ok((await post({ email: 'ada@example.com', interests: ['newsletter'] })).status === 200, 'same email again');
ok((await post({ phone: '0803 123 4567', interests: ['slaughter'] })).status === 200, 'phone sign-up saved');
let l = await list();
ok(l.length === 2, `no duplicates (${l.length} on the list)`);
ok(l[0].contact === 'ada@example.com' && l[0].interests.join() === 'newsletter', 'second sign-up updated the choice');
ok(l[1].via === 'phone' && l[1].contact === '08031234567', 'phone tidied');
ok((await live.read<Signup>('email/ada%40example.com'))?.data.contact === 'ada@example.com', 'one entry per person');
ok(csvText().includes('"ada@example.com","Email","Newsletter"') && csvText().includes('="08031234567","Phone","Slaughtering days"'), 'CSV lists both');

const statuses = await Promise.all(Array.from({ length: 25 }, (_, i) => post({ email: `rush${i}@example.com` }).then((r) => r.status)));
ok(statuses.every((st) => st === 200), '25 sign-ups at the same moment all answered OK');
const people = (await live.keys('email/')).length;
l = await list();
ok(people === 26 && l.length === 27, `…and all kept (${people} email entries, ${l.length} on the list)`);
ok(csvText().trim().split('\r\n').length === 28, `CSV has all 27 rows (${csvText().trim().split('\r\n').length - 1})`);
ok((await live.keys('pending/')).length === 0, 'nothing left queued');

await post({ email: 'preview@example.com' }, preview);
const prev = (await preview.read<{ list: Signup[] }>('list.json'))?.data.list;
ok(prev?.length === 1 && !(await list()).some((s) => s.contact === 'preview@example.com'), 'previews use their own folder');

// The Vercel build in a browser, with the function at /api/subscribe and every other URL sent to the app.
const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const types: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.json': 'application/json', '.woff2': 'font/woff2' };
const site = createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', 'http://x');
  if (url.pathname === '/api/subscribe') {
    const chunks: Buffer[] = [];
    for await (const c of req) chunks.push(c as Buffer);
    const r = await handle(new Request(url, { method: req.method, body: req.method === 'POST' ? Buffer.concat(chunks) : undefined }), live);
    res.writeHead(r.status, { 'Content-Type': 'application/json' }).end(await r.text());
    return;
  }
  let file = join(dist, decodeURIComponent(url.pathname));
  if (!existsSync(file) || statSync(file).isDirectory()) file = join(dist, 'index.html');
  res.writeHead(200, { 'Content-Type': types[extname(file)] ?? 'application/octet-stream' }).end(readFileSync(file));
}).listen(0);
const base = `http://127.0.0.1:${(site.address() as { port: number }).port}`;

const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch();
const page = await browser.newPage();
const errors: string[] = [];
page.on('pageerror', (e: Error) => errors.push(e.message));
await page.goto(base + '/');
const band = page.locator('#subscribe form');
await band.scrollIntoViewIfNeeded();
await band.locator('input[type=email]').fill('home.band@example.com');
await band.getByRole('button', { name: 'Subscribe' }).click();
await page.getByText('You’re subscribed.').waitFor();
ok((await list()).some((s) => s.contact === 'home.band@example.com'), 'home page sign-up reached the list');
await page.goto(base + '/shop');
const foot = page.locator('.footer-sub form');
await foot.scrollIntoViewIfNeeded();
await foot.getByRole('radio', { name: /Phone/ }).click();
await foot.getByLabel('Newsletter & offers').uncheck();
await foot.locator('input[type=tel]').fill('+234 803 765 4321');
await foot.getByRole('button', { name: 'Subscribe' }).click();
await page.locator('.footer-sub').getByText('You’re subscribed.').waitFor();
const ph = (await list()).find((s) => s.contact === '+2348037654321');
ok(ph?.interests.join() === 'slaughter', 'footer phone sign-up reached the list with its choice');
ok(!errors.length, `no page errors ${errors.join(' | ')}`);
await browser.close();
site.close();
console.log(failed ? `\n${failed} failed` : '\nall passed');
process.exit(failed ? 1 : 0);
