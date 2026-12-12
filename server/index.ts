// Goldenshak Farms server: the API, uploaded photos and (in production) the built storefront, all from one process.
//   npm run dev     -> API on :8787, Vite on :5173 proxies /api to it
//   npm run build && npm start   -> everything on :8787 (set PORT to change)
import { env, paystackEnabled } from './env.ts'; // first: loads .env before anything reads process.env
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { Hono } from 'hono';
import { csrf } from 'hono/csrf';
import { secureHeaders } from 'hono/secure-headers';
import { seedIfEmpty } from './db.ts';
import { adminApi } from './routes/admin.ts';
import { publicApi } from './routes/public.ts';

seedIfEmpty();

const app = new Hono();
app.use('*', secureHeaders({ crossOriginResourcePolicy: 'same-origin', contentSecurityPolicy: undefined }));
// Reject cross-site form posts. Same-origin requests (the storefront and admin panel) pass.
app.use('/api/*', csrf({ origin: (origin, c) => !origin || new URL(origin).host === (c.req.header('x-forwarded-host') ?? c.req.header('host')) }));

app.route('/api/admin', adminApi);
app.route('/api', publicApi);
app.all('/api/*', (c) => c.json({ error: 'Not found' }, 404));

const dist = resolve(import.meta.dirname, '../dist');
if (existsSync(join(dist, 'index.html'))) {
  const indexHtml = readFileSync(join(dist, 'index.html'), 'utf8');
  app.use('/assets/*', async (c, next) => {
    c.header('Cache-Control', 'public, max-age=31536000, immutable');
    await next();
  });
  app.use('*', serveStatic({ root: './dist' }));
  app.get('*', (c) => c.html(indexHtml)); // client-side routes such as /shop and /admin
}

const port = env.port;
serve({ fetch: app.fetch, port }, () => {
  console.log(`Goldenshak server on http://localhost:${port}`);
  console.log(`  Card payments (Paystack): ${paystackEnabled() ? `on, ${env.paystack.secretKey!.startsWith('sk_live_') ? 'LIVE' : 'test'} mode` : 'off (no PAYSTACK_SECRET_KEY set)'}`);
  console.log(`  Email: ${env.mail.host ? `via ${env.mail.host}` : 'off (SMTP_HOST not set): emails are printed here instead'}`);
  if (env.production && !env.siteUrl) console.warn('  PUBLIC_SITE_URL is not set: reset links and Paystack returns will use the request address.');
});
