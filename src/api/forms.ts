import { delay, http, useMock } from './client';

// Expected backend endpoints:
//   POST /newsletter  { email }                         -> { ok: true }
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

export async function subscribe(email: string): Promise<{ ok: true }> {
  if (!isEmail(email)) throw new Error('Enter a valid email address.');
  if (!useMock) return http('/newsletter', { method: 'POST', body: JSON.stringify({ email: email.trim() }) });
  keep('gshak.newsletter', { email: email.trim() });
  return delay({ ok: true as const }, 500);
}

export async function sendEnquiry(e: Enquiry): Promise<{ ok: true; id: string }> {
  if (!isEmail(e.email)) throw new Error('Enter a valid email address.');
  if (!useMock) return http('/enquiries', { method: 'POST', body: JSON.stringify(e) });
  const id = `ENQ-${Date.now().toString(36).toUpperCase()}`;
  keep('gshak.enquiries', { id, ...e });
  return delay({ ok: true as const, id }, 600);
}
