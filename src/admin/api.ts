// Admin API client. Staff sessions use an httpOnly cookie set by the server, so no token is kept in the browser.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { API_URL } from '../api/client';
import type { ContentKey, Coupon, SiteContent } from '../content/types';
import type { Category, Order, Product } from '../types';

export type Role = 'owner' | 'editor';
export interface Admin { id: number; email: string; name: string; role: Role }
export type AdminProduct = Product & { published: boolean };
export type AdminCategory = Category & { visible: boolean };
export interface MediaItem { id: string; ref: string; name: string; alt: string; width: number; height: number; bytes: number; created_at: string }
export interface Enquiry { id: string; createdAt: string; handled: boolean; name: string; email: string; phone?: string; topic: string; message: string }
export interface Activity { at: string; who: string; action: string; target: string }
export interface Overview {
  products: number; hiddenProducts: number; outOfStock: number; categories: number; orders: number; pendingOrders: number;
  paidOrders: number; revenue: number;
  newMessages: number; subscribers: number; activity: Activity[];
}
export interface Staff { id: number; email: string; name: string; role: Role; created_at: string }

export class SessionExpired extends Error {}

export async function api<T>(path: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  const { json, ...rest } = init;
  const res = await fetch(`${API_URL}/admin${path}`, {
    credentials: 'same-origin',
    ...rest,
    headers: json !== undefined ? { 'Content-Type': 'application/json', ...rest.headers } : rest.headers,
    body: json !== undefined ? JSON.stringify(json) : rest.body,
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && !path.startsWith('/login')) throw new SessionExpired(data.error ?? 'Please sign in again.');
  if (!res.ok) throw new Error(data.error ?? `Something went wrong (${res.status}).`);
  return data as T;
}

/* ---------- Query hooks ---------- */

export const useSession = () =>
  useQuery({ queryKey: ['admin', 'session'], queryFn: () => api<{ needsSetup: boolean; admin: Admin | null }>('/session'), retry: false });

export const useAdminProducts = () => useQuery({ queryKey: ['admin', 'products'], queryFn: () => api<AdminProduct[]>('/products') });
export const useAdminCategories = () => useQuery({ queryKey: ['admin', 'categories'], queryFn: () => api<AdminCategory[]>('/categories') });
export const useCoupons = () => useQuery({ queryKey: ['admin', 'coupons'], queryFn: () => api<Coupon[]>('/coupons') });
export const useMedia = () => useQuery({ queryKey: ['admin', 'media'], queryFn: () => api<{ uploads: MediaItem[]; bundled: string[] }>('/media') });
export const useOrders = () => useQuery({ queryKey: ['admin', 'orders'], queryFn: () => api<Order[]>('/orders') });
export const useEnquiries = () => useQuery({ queryKey: ['admin', 'enquiries'], queryFn: () => api<Enquiry[]>('/enquiries') });
export interface Subscriber { id: number; email: string | null; phone: string | null; interests: string[]; created_at: string }
export const useSubscribers = () => useQuery({ queryKey: ['admin', 'subscribers'], queryFn: () => api<Subscriber[]>('/subscribers') });
export const useOverview = () => useQuery({ queryKey: ['admin', 'overview'], queryFn: () => api<Overview>('/overview') });
export const useStaff = () => useQuery({ queryKey: ['admin', 'staff'], queryFn: () => api<Staff[]>('/staff') });
export const useContentSection = <K extends ContentKey>(key: K) =>
  useQuery({ queryKey: ['admin', 'content', key], queryFn: () => api<SiteContent[K]>(`/content/${key}`) });

/** A save that refreshes the admin lists and the live storefront caches afterwards. */
export function useSave<V, R = unknown>(fn: (v: V) => Promise<R>, ...keys: string[][]) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      for (const k of keys) qc.invalidateQueries({ queryKey: k });
      qc.invalidateQueries({ queryKey: ['admin', 'overview'] });
      // Storefront caches, so "View site" shows the change straight away.
      for (const k of ['content', 'products', 'product', 'categories']) qc.invalidateQueries({ queryKey: [k] });
    },
  });
}

export async function uploadPhoto(file: File) {
  const body = new FormData();
  body.append('file', file);
  return api<{ id: string; ref: string }>('/media', { method: 'POST', body });
}
