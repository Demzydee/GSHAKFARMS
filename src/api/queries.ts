// TanStack Query hooks: cached, deduplicated data access for the UI.
// Components use these instead of calling the API functions directly.
import { useQuery } from '@tanstack/react-query';
import { defaultContent } from '../content/defaults';
import type { SiteContent } from '../content/types';
import { getCategories, getProduct, getProducts, type ProductQuery } from './catalog';
import { getContent } from './content';
import { getOrder, getPaymentMethods } from './orders';
import { myOrders } from './auth';

export const useCategories = () => useQuery({ queryKey: ['categories'], queryFn: getCategories, staleTime: 60_000 });

export const useProducts = (q: ProductQuery = {}) =>
  useQuery({ queryKey: ['products', q], queryFn: () => getProducts(q), staleTime: 60_000 });

export const useProduct = (slug: string) =>
  useQuery({ queryKey: ['product', slug], queryFn: () => getProduct(slug), staleTime: 60_000 });

export const useOrder = (id: string) => useQuery({ queryKey: ['order', id], queryFn: () => getOrder(id) });

export const useSiteContent = () => useQuery({ queryKey: ['content'], queryFn: getContent, staleTime: 60_000 });

/**
 * One part of the editable site content (home page, footer, settings…). Layout waits for the first load, so the
 * built-in defaults are only a fallback if the server can’t be reached.
 */
export function useContent<K extends keyof SiteContent>(key: K): SiteContent[K] {
  const { data } = useSiteContent();
  return data?.[key] ?? defaultContent[key];
}

export const usePaymentMethods = () => useQuery({ queryKey: ['payment-methods'], queryFn: getPaymentMethods, staleTime: 60_000 });

export const useMyOrders = (enabled: boolean) => useQuery({ queryKey: ['my-orders'], queryFn: myOrders, enabled });
