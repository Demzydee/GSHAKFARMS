import { defaultContent, defaultCoupons } from '../content/defaults';
import { applyCoupon, lagosToday } from '../content/pricing';
import type { SiteContent } from '../content/types';
import { delay, http, useMock } from './client';

// Endpoints:
//   GET  /content                     -> SiteContent (everything staff edit in the admin panel)
//   POST /coupons/check { code, subtotal } -> { code, description, discount }

export function getContent(): Promise<SiteContent> {
  return useMock ? delay(defaultContent, 0) : http('/content');
}

export async function checkCoupon(code: string, subtotal: number): Promise<{ code: string; description: string; discount: number }> {
  if (!useMock) return http('/coupons/check', { method: 'POST', body: JSON.stringify({ code, subtotal }) });
  const r = applyCoupon(defaultCoupons.find((c) => c.code === code.trim().toUpperCase()), subtotal, lagosToday());
  if (!r.ok) throw new Error(r.reason);
  return delay({ code: r.coupon.code, description: r.coupon.description, discount: r.discount });
}
