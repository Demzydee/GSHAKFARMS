import type { CheckoutPayload, Order } from '../types';
import { delay, http, useMock } from './client';

// Expected backend endpoint:
//   POST /orders  (CheckoutPayload) -> Order
// The backend should recompute prices and totals server-side; the client total is display-only.

export async function placeOrder(payload: CheckoutPayload, clientTotal: number): Promise<Order> {
  if (!useMock) return http('/orders', { method: 'POST', body: JSON.stringify(payload) });
  const order: Order = {
    id: `GLD-${Date.now().toString(36).toUpperCase()}`,
    createdAt: new Date().toISOString(),
    total: clientTotal,
    status: 'pending',
    payload,
  };
  sessionStorage.setItem(`gshak.order.${order.id}`, JSON.stringify(order));
  return delay(order, 500);
}

export function getOrder(id: string): Promise<Order | undefined> {
  if (!useMock) return http(`/orders/${id}`);
  const raw = sessionStorage.getItem(`gshak.order.${id}`);
  return delay(raw ? (JSON.parse(raw) as Order) : undefined);
}
