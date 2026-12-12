// A stand-in for the Paystack API, for trying the whole card checkout on your own computer without Paystack keys
// or internet. It is NOT used in production.
//
//   1. In .env:  PAYSTACK_SECRET_KEY=sk_test_local_mock   PAYSTACK_BASE_URL=http://localhost:8790
//   2. npm run paystack:mock   (in one terminal)      npm run dev   (in another)
//   3. Check out with "Card": you land on a fake payment page with Pay and Cancel buttons.
//
// It implements the three things the shop uses: POST /transaction/initialize, GET /transaction/verify/:reference,
// and a webhook (charge.success, signed with the secret key exactly as Paystack signs it) sent to WEBHOOK_URL.
import { createHmac } from 'node:crypto';
import { createServer } from 'node:http';

const PORT = Number(process.env.PAYSTACK_MOCK_PORT ?? 8790);
const SECRET = process.env.PAYSTACK_SECRET_KEY ?? 'sk_test_local_mock';
const WEBHOOK_URL = process.env.WEBHOOK_URL ?? 'http://localhost:8787/api/payments/paystack/webhook';
const tx = new Map();

const json = (res, code, body) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(body)); };
const readBody = (req) => new Promise((r) => { let b = ''; req.on('data', (d) => (b += d)); req.on('end', () => r(b)); });
const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);

async function sendWebhook(t) {
  const body = JSON.stringify({ event: 'charge.success', data: publicTx(t) });
  const signature = createHmac('sha512', SECRET).update(body).digest('hex');
  try {
    const r = await fetch(WEBHOOK_URL, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-paystack-signature': signature }, body });
    console.log(`[paystack-mock] webhook ${t.reference} -> ${r.status}`);
  } catch (e) {
    console.log(`[paystack-mock] webhook failed: ${e.message}`);
  }
}
const publicTx = (t) => ({
  id: t.id, status: t.status, reference: t.reference, amount: t.amount, currency: t.currency, channel: 'card',
  paid_at: t.paidAt ?? null, gateway_response: t.status === 'success' ? 'Approved' : t.status, metadata: t.metadata,
  customer: { email: t.email },
});

createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  const authed = req.headers.authorization === `Bearer ${SECRET}`;

  if (req.method === 'POST' && url.pathname === '/transaction/initialize') {
    if (!authed) return json(res, 401, { status: false, message: 'Invalid key' });
    const b = JSON.parse((await readBody(req)) || '{}');
    if (!b.email || !Number.isInteger(b.amount) || b.amount < 100) return json(res, 400, { status: false, message: 'Invalid amount or email' });
    const reference = b.reference ?? `T${Date.now()}`;
    if (tx.has(reference)) return json(res, 400, { status: false, message: 'Duplicate Transaction Reference' });
    tx.set(reference, { id: tx.size + 1, reference, amount: b.amount, currency: b.currency ?? 'NGN', email: b.email, callback: b.callback_url, metadata: b.metadata, status: 'abandoned' });
    return json(res, 200, { status: true, message: 'Authorization URL created', data: { authorization_url: `http://localhost:${PORT}/pay/${reference}`, access_code: `ac_${reference}`, reference } });
  }

  const verify = url.pathname.match(/^\/transaction\/verify\/(.+)$/);
  if (req.method === 'GET' && verify) {
    if (!authed) return json(res, 401, { status: false, message: 'Invalid key' });
    const t = tx.get(decodeURIComponent(verify[1]));
    return t ? json(res, 200, { status: true, message: 'Verification successful', data: publicTx(t) }) : json(res, 400, { status: false, message: 'Transaction reference not found' });
  }

  const pay = url.pathname.match(/^\/pay\/([^/]+)(?:\/(success|fail|cancel))?$/);
  if (pay) {
    const t = tx.get(decodeURIComponent(pay[1]));
    if (!t) return json(res, 404, { status: false, message: 'Unknown transaction' });
    const back = `${t.callback}${t.callback.includes('?') ? '&' : '?'}trxref=${encodeURIComponent(t.reference)}&reference=${encodeURIComponent(t.reference)}`;
    if (req.method === 'POST' && pay[2]) {
      if (pay[2] === 'success') { t.status = 'success'; t.paidAt = new Date().toISOString(); await sendWebhook(t); }
      if (pay[2] === 'fail') t.status = 'failed';
      res.writeHead(303, { Location: pay[2] === 'cancel' ? t.metadata?.cancel_action ?? back : back });
      return res.end();
    }
    res.writeHead(200, { 'Content-Type': 'text/html' });
    return res.end(`<!doctype html><meta name=viewport content="width=device-width"><title>Paystack (local test)</title>
<body style="font-family:system-ui;max-width:420px;margin:60px auto;padding:0 16px">
<p style="background:#fff4d6;padding:8px 12px;border-radius:6px">Local test payment page. No money moves.</p>
<h1>Pay NGN ${(t.amount / 100).toLocaleString()}</h1><p>${esc(t.email)}<br>Reference ${esc(t.reference)}</p>
<form method=post action="/pay/${esc(t.reference)}/success"><button style="padding:12px 24px;font-size:16px">Pay (test success)</button></form><br>
<form method=post action="/pay/${esc(t.reference)}/fail"><button>Decline (test failure)</button></form><br>
<form method=post action="/pay/${esc(t.reference)}/cancel"><button>Cancel payment</button></form></body>`);
  }
  json(res, 404, { status: false, message: 'Not found' });
}).listen(PORT, () => console.log(`[paystack-mock] fake Paystack API on http://localhost:${PORT} (webhooks to ${WEBHOOK_URL})`));
