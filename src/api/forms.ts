import { delay, http, useMock } from './client';

// Expected backend endpoints:
//   POST /newsletter  { email? | phone?, interests }    -> { ok: true }
//   POST /enquiries   Enquiry                           -> { ok: true, id }
// Until the backend exists, submissions are kept in localStorage so nothing is lost while testing.

export type EnquiryTopic = 'order' | 'wholesale' | 'farm-inputs' | 'partnership' | 'other';
export interface Enquiry { name: string; email: string; phone?: string; topic: EnquiryTopic; message: string }

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const isEmail = (v: string) => EMAIL.test(v.trim());

function keep(key: string, value: unknown) {
  const list = JSON.parse(localStorage.getItem(key) ?? '[]') as unknown[];
  list.push({ ...(value as object), at: new Date().toISOString() });
  localStorage.setItem(key, JSON.stringify(list));
}

export type Interest = 'slaughter' | 'newsletter';
export const INTEREST_LABELS: Record<Interest, string> = { slaughter: 'Slaughtering-day updates', newsletter: 'Newsletter & offers' };
export interface Subscription { email?: string; phone?: string; interests: Interest[] }

/** Nigerian and international numbers: 10 to 15 digits, an optional leading +, spaces and dashes allowed. */
export const cleanPhone = (v: string) => v.trim().replace(/[\s().-]/g, '');
export const isPhone = (v: string) => /^\+?\d{10,15}$/.test(cleanPhone(v));

// The Netlify site has no Goldenshak server, so there sign-ups go to a small Netlify function
// (netlify/functions/subscribe.mts) that keeps them in Netlify Blobs. Set VITE_NETLIFY_SIGNUPS=true only for builds
// hosted on Netlify (netlify.toml does).
const netlifySignups = import.meta.env.VITE_NETLIFY_SIGNUPS === 'true';

export async function subscribe(sub: Subscription): Promise<{ ok: true }> {
  const email = sub.email?.trim() || undefined;
  const phone = sub.phone ? cleanPhone(sub.phone) : undefined;
  if (phone ? !isPhone(phone) : !isEmail(email ?? '')) throw new Error(phone ? 'Enter a valid phone number.' : 'Enter a valid email address.');
  const clean = { email, phone, interests: sub.interests };
  if (!useMock) return http('/newsletter', { method: 'POST', body: JSON.stringify(clean) });
  if (netlifySignups) {
    let res: Response | undefined;
    try {
      res = await fetch('/.netlify/functions/subscribe', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(clean),
      });
    } catch { /* offline: falls through to the message below */ }
    if (!res?.ok) {
      const msg = await res?.json().then((b: { error?: string }) => b.error).catch(() => undefined);
      throw new Error(msg ?? 'Sorry, we couldn’t save that just now. Please try again, or message us on the Contact page.');
    }
    return { ok: true };
  }
  keep('gshak.newsletter', clean);
  return delay({ ok: true as const }, 500);
}

export async function sendEnquiry(e: Enquiry): Promise<{ ok: true; id: string }> {
  if (!isEmail(e.email)) throw new Error('Enter a valid email address.');
  if (!useMock) return http('/enquiries', { method: 'POST', body: JSON.stringify(e) });
  const id = `ENQ-${Date.now().toString(36).toUpperCase()}`;
  keep('gshak.enquiries', { id, ...e });
  return delay({ ok: true as const, id }, 600);
}
