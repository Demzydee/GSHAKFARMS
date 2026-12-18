// Checks the Netlify sign-up function (netlify/functions/subscribe.mts) against a local Netlify Blobs server, then
// clicks through the Netlify build of the shop (VITE_MOCK + VITE_NETLIFY_SIGNUPS) with the function behind it.
//   npm run build:netlify && npx tsx e2e/netlify-signups.mts
import { createServer } from 'node:http';
import { mkdtempSync, readFileSync, existsSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, extname } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { BlobsServer } from '@netlify/blobs/server';
import { getStore } from '@netlify/blobs';
import handler, { type Signup } from '../netlify/functions/subscribe.mts';

let failed = 0;
const ok = (cond: unknown, what: string) => { console.log(`${cond ? 'PASS' : 'FAIL'}  ${what}`); if (!cond) failed++; };

const blobs = new BlobsServer({ directory: mkdtempSync(join(tmpdir(), 'blobs-')), token: 'local-token', port: 0 });
const { port } = await blobs.start();
const edge = `http://127.0.0.1:${port}`;
process.env.NETLIFY_BLOBS_CONTEXT = Buffer.from(JSON.stringify({ edgeURL: edge, uncachedEdgeURL: edge, siteID: 'site', token: 'local-token' })).toString('base64');

const prod = { deploy: { context: 'production' } };
const post = (body: unknown, ctx = prod) => handler(new Request('http://x/.netlify/functions/subscribe', { method: 'POST', body: JSON.stringify(body) }), ctx);
const live = getStore({ name: 'subscribers', consistency: 'strong' });
const list = async () => ((await live.get('list.json', { type: 'json' })) ?? []) as Signup[];

ok((await handler(new Request('http://x', { method: 'GET' }), prod)).status === 200, 'health check answers');
ok((await post({ email: 'not-an-email' })).status === 400, 'bad email refused');
ok((await post({ phone: '12' })).status === 400, 'bad phone refused');
ok((await handler(new Request('http://x', { method: 'POST', body: '{oops' }), prod)).status === 400, 'broken body refused');
ok((await post({ email: 'Ada@Example.com', interests: ['slaughter', 'newsletter'] })).status === 200, 'email sign-up saved');
ok((await post({ email: 'ada@example.com', interests: ['newsletter'] })).status === 200, 'same email again');
ok((await post({ phone: '0803 123 4567', interests: ['slaughter'] })).status === 200, 'phone sign-up saved');
let l = await list();
ok(l.length === 2, `no duplicates (${l.length} on the list)`);
ok(l[0].contact === 'ada@example.com' && l[0].interests.join() === 'newsletter', 'second sign-up updated the choice');
ok(l[1].via === 'phone' && l[1].contact === '08031234567', 'phone tidied');
ok((await live.get('email/ada@example.com', { type: 'json' }))?.contact === 'ada@example.com', 'one entry per person');
const csv = await live.get('subscribers.csv', { type: 'text' });
ok(csv.includes('"ada@example.com","Email","Newsletter"') && csv.includes('="08031234567","Phone","Slaughtering days"'), 'CSV lists both');

const statuses = await Promise.all(Array.from({ length: 25 }, (_, i) => post({ email: `rush${i}@example.com` }).then((r) => r.status)));
ok(statuses.every((st) => st === 200), '25 sign-ups at the same moment all answered OK');
const people = (await live.list({ prefix: 'email/' })).blobs.length;
l = await list();
ok(people === 26 && l.length === 27, `…and all kept (${people} email entries, ${l.length} on the list)`);
const csvNow = await live.get('subscribers.csv', { type: 'text' });
ok(csvNow.trim().split('\r\n').length === 28, `CSV has all 27 rows (${csvNow.trim().split('\r\n').length - 1})`);

await post({ email: 'preview@example.com' }, { deploy: { context: 'deploy-preview' } });
const preview = (await getStore('subscribers-preview').get('list.json', { type: 'json' })) as Signup[];
ok(preview?.length === 1 && !(await list()).some((s) => s.contact === 'preview@example.com'), 'previews use their own list');

// The Netlify build in a browser, with the function at /.netlify/functions/subscribe.
const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const types: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.json': 'application/json', '.woff2': 'font/woff2' };
const site = createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', 'http://x');
  if (url.pathname === '/.netlify/functions/subscribe') {
    const chunks: Buffer[] = [];
    for await (const c of req) chunks.push(c as Buffer);
    const r = await handler(new Request(url, { method: req.method, body: req.method === 'POST' ? Buffer.concat(chunks) : undefined }), prod);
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
await blobs.stop();
console.log(failed ? `\n${failed} failed` : '\nall passed');
process.exit(failed ? 1 : 0);
