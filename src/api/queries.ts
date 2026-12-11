// TanStack Query hooks: cached, deduplicated data access for the UI.
// Components use these instead of calling the API functions directly.
import { useQuery } from '@tanstack/react-query';
import { getCategories, getProduct, getProducts, type ProductQuery } from './catalog';
import { getOrder } from './orders';

export const useCategories = () => useQuery({ queryKey: ['categories'], queryFn: getCategories, staleTime: Infinity });

export const useProducts = (q: ProductQuery = {}) =>
  useQuery({ queryKey: ['products', q], queryFn: () => getProducts(q), staleTime: 60_000 });

export const useProduct = (slug: string) =>
  useQuery({ queryKey: ['product', slug], queryFn: () => getProduct(slug), staleTime: 60_000 });

export const useOrder = (id: string) => useQuery({ queryKey: ['order', id], queryFn: () => getOrder(id) });
