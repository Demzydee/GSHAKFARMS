// Paystack payments: start a transaction, check it, and apply the result to the order.
// Docs: https://paystack.com/docs/api/transaction/ and https://paystack.com/docs/payments/webhooks/
// Amounts go to Paystack in kobo (naira × 100). The order total is always the server's own figure.
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import type { Order, OrderPayment } from '../src/types.ts';
import { db, logActivity, now } from './db.ts';
import { env } from './env.ts';
import { sendMail } from './mail.ts';
import { money } from '../src/utils/format.ts';

export class PaystackError extends Error {}

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${env.paystack.baseUrl}${path}`, {
      ...init,
      headers: { Authorization: `Bearer ${env.paystack.secretKey}`, 'Content-Type': 'application/json', ...init?.headers },
      signal: AbortSignal.timeout(20_000),
    });
  } catch (e) {
    console.error('[paystack] could not reach Paystack:', (e as Error).message);
    throw new PaystackError('We couldn’t reach the payment service. Please try again in a moment.');
  }
  const body = (await res.json().catch(() => ({}))) as { status?: boolean; message?: string; data?: T };
  if (!res.ok || !body.status || !body.data) {
    console.error(`[paystack] ${path} failed (${res.status}):`, body.message);
    throw new PaystackError(res.status === 401 ? 'Card payments are not set up correctly yet. Please choose another payment method.' : (body.message ?? 'The payment service returned an error.'));
  }
  return body.data;
}

/* ---------- Orders ---------- */

export function loadOrder(id: string): Order | undefined {
  const row = db.prepare('SELECT data FROM orders WHERE id = ?').get(id) as { data: string } | undefined;
  return row ? (JSON.parse(row.data) as Order) : undefined;
}
export function saveOrder(order: Order) {
  db.prepare('UPDATE orders SET status = ?, total = ?, data = ? WHERE id = ?').run(order.status, order.total, JSON.stringify(order), order.id);
}
const paymentOf = (o: Order): OrderPayment => o.payment ?? { status: 'unpaid' };

/* ---------- Start a payment ---------- */

/** Creates a Paystack transaction for the order and returns the page to send the shopper to. */
export async function initializePayment(order: Order, callbackUrl: string) {
  const reference = `${order.id}-${randomBytes(3).toString('hex')}`;
  const amount = order.total * 100;
  const data = await call<{ authorization_url: string; access_code: string; reference: string }>('/transaction/initialize', {
    method: 'POST',
    body: JSON.stringify({
      email: order.payload.customer.email,
      amount,
      currency: 'NGN',
      reference,
      callback_url: callbackUrl,
      metadata: {
        order_id: order.id,
        cancel_action: callbackUrl,
        custom_fields: [
          { display_name: 'Order', variable_name: 'order_id', value: order.id },
          { display_name: 'Customer', variable_name: 'customer', value: order.payload.customer.fullName },
        ],
      },
    }),
  });
  db.prepare('INSERT INTO payments (reference, order_id, provider, amount, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .run(data.reference, order.id, 'paystack', amount, 'pending', now(), now());
  order.payment = { ...paymentOf(order), provider: 'paystack', reference: data.reference };
  saveOrder(order);
  return { authorizationUrl: data.authorization_url, reference: data.reference };
}

/* ---------- Check a payment and apply it ---------- */

export interface PaystackTransaction {
  status: string; // success, failed, abandoned, ongoing, pending, reversed…
  reference: string;
  amount: number;
  currency: string;
  channel?: string;
  paid_at?: string | null;
  gateway_response?: string;
}

export const verifyTransaction = (reference: string) =>
  call<PaystackTransaction>(`/transaction/verify/${encodeURIComponent(reference)}`);

/**
 * Applies a transaction to its order. Safe to call any number of times (the return page and the webhook both do).
 * An order is only marked paid when Paystack says success AND the amount and currency match the order.
 */
export function applyTransaction(tx: PaystackTransaction, via: string): Order | undefined {
  const pay = db.prepare('SELECT order_id, amount FROM payments WHERE reference = ?').get(tx.reference) as { order_id: string; amount: number } | undefined;
  if (!pay) {
    console.warn(`[paystack] ${via}: unknown reference ${tx.reference}`);
    return;
  }
  const order = loadOrder(pay.order_id);
  if (!order) return;
  db.prepare('UPDATE payments SET status = ?, updated_at = ?, raw = ? WHERE reference = ?').run(tx.status, now(), JSON.stringify(tx), tx.reference);
  const payment = paymentOf(order);
  if (payment.status === 'paid') return order; // already done (e.g. the webhook beat the return page)

  if (tx.status === 'success') {
    if (tx.amount !== order.total * 100 || tx.currency !== 'NGN') {
      console.error(`[paystack] ${tx.reference}: paid ${tx.currency} ${tx.amount / 100} but order ${order.id} is NGN ${order.total}. Not marking it paid.`);
      order.payment = { ...payment, status: 'failed', reference: tx.reference };
      saveOrder(order);
      logActivity('Paystack', 'flagged a payment amount mismatch on', `order ${order.id}`);
      return order;
    }
    order.payment = { status: 'paid', provider: 'paystack', reference: tx.reference, paidAt: tx.paid_at ?? now(), channel: tx.channel };
    if (order.status === 'pending') order.status = 'confirmed';
    saveOrder(order);
    logActivity('Paystack', 'received payment for', `order ${order.id}`);
    void sendMail(order.payload.customer.email, `Payment received for order ${order.id}`,
      `Hello ${order.payload.customer.fullName},\n\nWe have received your payment of ${money(order.total)} for order ${order.id}. ` +
      `We will deliver on ${order.payload.deliveryDate} (${order.payload.deliveryWindow}).\n\nThank you for shopping with Goldenshak Farms.`);
    return order;
  }
  if (['failed', 'abandoned', 'reversed'].includes(tx.status) && payment.reference === tx.reference) {
    order.payment = { ...payment, status: tx.status === 'reversed' ? 'refunded' : 'failed' };
    saveOrder(order);
  }
  return order;
}

/* ---------- Webhook signature ---------- */

/** Paystack signs each webhook body with HMAC-SHA512 using your secret key, in the x-paystack-signature header. */
export function validSignature(rawBody: string, signature: string | undefined) {
  if (!signature || !env.paystack.secretKey) return false;
  const want = Buffer.from(createHmac('sha512', env.paystack.secretKey).update(rawBody).digest('hex'));
  const got = Buffer.from(signature);
  return want.length === got.length && timingSafeEqual(want, got);
}
