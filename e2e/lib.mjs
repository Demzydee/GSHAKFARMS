// Shared helpers for the end-to-end browser checks. See e2e/README.md for how to run them.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { readFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// Scratch folder: /tmp on Mac and Linux (as in e2e/README.md), the user's temp folder on Windows.
export const TMP = process.platform === 'win32' ? tmpdir() : '/tmp';

export const BASE = process.env.BASE ?? 'http://localhost:5173';
// The server's log file: password-reset links are read from it (emails are printed there while SMTP is off).
export const LOG = process.env.SERVER_LOG ?? join(TMP, 'goldenshak-server.log');
const SHOTS = process.env.SHOTS ?? join(TMP, 'goldenshak-e2e-shots');
mkdirSync(SHOTS, { recursive: true });

export const results = [];
let current = '';

export async function launch() {
  const browser = await chromium.launch();
  return browser;
}

/** New page that records console errors, page errors and 5xx responses against the current step. */
export async function newPage(browser, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, ...opts });
  const page = await ctx.newPage();
  page.problems = [];
  page.on('pageerror', (e) => page.problems.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error' && !/Failed to load resource: the server responded with a status of (400|401|404|409|429)/.test(m.text())) page.problems.push(`console: ${m.text()}`);
  });
  page.on('response', (r) => { if (r.status() >= 500) page.problems.push(`HTTP ${r.status()} ${r.url()}`); });
  page.on('dialog', (d) => (page.onDialog ? page.onDialog(d) : d.accept()));
  return page;
}

export async function step(page, name, fn) {
  current = name;
  const before = page.problems.length;
  const t = Date.now();
  try {
    await fn();
    const extra = page.problems.slice(before);
    results.push({ name, ok: extra.length === 0, ms: Date.now() - t, note: extra.join(' | ') });
    console.log(`${extra.length ? 'WARN' : 'PASS'}  ${name}${extra.length ? `  <- ${extra.join(' | ')}` : ''}`);
  } catch (e) {
    const file = `${SHOTS}/${results.length}-${name.replace(/[^a-z0-9]+/gi, '-').slice(0, 60)}.png`;
    await page.screenshot({ path: file, fullPage: false }).catch(() => {});
    results.push({ name, ok: false, ms: Date.now() - t, note: `${e.message.split('\n')[0]} (${file})` });
    console.log(`FAIL  ${name}  <- ${e.message.split('\n').slice(0, 3).join(' ')}  ${file}`);
  }
}

export function expect(cond, msg) {
  if (!cond) throw new Error(`expected: ${msg}`);
}

/** Latest link of the given kind printed to the server log by the mail fallback. */
export function lastLink(pattern) {
  const log = readFileSync(LOG, 'utf8');
  const all = [...log.matchAll(pattern)];
  return all.at(-1)?.[0];
}

export async function toast(page, text) {
  await page.locator('[data-sonner-toast]').filter({ hasText: text }).first().waitFor({ timeout: 8000 });
}

export function summary() {
  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} steps clean`);
  for (const f of failed) console.log(` - ${f.name}: ${f.note}`);
  return failed.length;
}
