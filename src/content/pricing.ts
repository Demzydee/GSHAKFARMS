// Pricing rules shared by checkout (for display) and the server (the source of truth when an order is placed).
import { slugify } from './schema';
import type { Coupon, Settings } from './types';

export const windowId = (label: string) => slugify(label);

export function deliveryFee(settings: Settings, windowKey: string, subtotal: number): number | undefined {
  const w = settings.delivery.windows.find((x) => windowId(x.label) === windowKey);
  if (!w) return undefined;
  const free = settings.delivery.freeThreshold > 0 && subtotal >= settings.delivery.freeThreshold;
  return free ? 0 : w.fee;
}

export type CouponResult = { ok: true; discount: number; coupon: Coupon } | { ok: false; reason: string };

const day = (s: string) => s.slice(0, 10);

/** Works out a coupon's discount. `today` is YYYY-MM-DD in the store's time zone. */
export function applyCoupon(c: Coupon | undefined, subtotal: number, today: string): CouponResult {
  if (!c || !c.active) return { ok: false, reason: 'That code isn’t valid.' };
  if (c.startsAt && today < day(c.startsAt)) return { ok: false, reason: 'That code isn’t active yet.' };
  if (c.endsAt && today > day(c.endsAt)) return { ok: false, reason: 'That code has expired.' };
  if (c.maxUses > 0 && (c.uses ?? 0) >= c.maxUses) return { ok: false, reason: 'That code has been used up.' };
  if (subtotal < c.minSubtotal) return { ok: false, reason: `That code needs an order of at least ₦${c.minSubtotal.toLocaleString('en-NG')}.` };
  const raw = c.type === 'percent' ? Math.round((subtotal * Math.min(c.value, 100)) / 100) : Math.round(c.value);
  return { ok: true, discount: Math.min(raw, subtotal), coupon: c };
}

/** Today's date in Lagos (YYYY-MM-DD), so coupon start and end days match the store's calendar. */
export const lagosToday = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Lagos' });
