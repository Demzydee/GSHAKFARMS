import type { CheckoutPayload, Order } from '../types';
import { delay, http, useMock } from './client';

// Endpoints (server/routes/public.ts):
//   POST /orders  (CheckoutPayload) -> Order        the server recomputes prices; the client total is display-only
//   GET  /orders/:id -> Order
//   GET  /payments/methods -> { card, transfer, pay_on_delivery }   which payment options checkout may show
//   POST /orders/:id/pay -> { authorizationUrl, reference }         starts a Paystack payment for a card order
//   GET  /orders/:id/verify?reference= -> Order                     checks a Paystack payment after the shopper returns

export type PaymentMethods = Record<CheckoutPayload['paymentMethod'], boolean>;

export async function placeOrder(payload: CheckoutPayload, clientTotal: number): Promise<Order> {
  if (!useMock) return http('/orders', { method: 'POST', body: JSON.stringify(payload) });
  const order: Order = {
    id: `GLD-${Date.now().toString(36).toUpperCase()}`,
    createdAt: new Date().toISOString(),
    total: clientTotal,
    status: 'pending',
    payment: { status: 'unpaid' },
    payload,
  };
  sessionStorage.setItem(`gshak.order.${order.id}`, JSON.stringify(order));
  return delay(order, 500);
}

export function getOrder(id: string): Promise<Order | undefined> {
  if (!useMock) return http(`/orders/${encodeURIComponent(id)}`);
  const raw = sessionStorage.getItem(`gshak.order.${id}`);
  return delay(raw ? (JSON.parse(raw) as Order) : undefined);
}

export const getPaymentMethods = (): Promise<PaymentMethods> =>
  useMock ? delay({ card: false, transfer: true, pay_on_delivery: true }) : http('/payments/methods');

export const startPayment = (orderId: string) =>
  http<{ authorizationUrl: string; reference: string }>(`/orders/${encodeURIComponent(orderId)}/pay`, { method: 'POST' });

export const verifyPayment = (orderId: string, reference: string) =>
  http<Order>(`/orders/${encodeURIComponent(orderId)}/verify?reference=${encodeURIComponent(reference)}`);
