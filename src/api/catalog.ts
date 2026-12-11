import type { Category, Product } from '../types';
import { categories, products } from '../data/catalog';
import { delay, http, useMock } from './client';

// Expected backend endpoints:
//   GET /categories                       -> Category[]
//   GET /products?category=&q=&tag=       -> Product[]
//   GET /products/:slug                   -> Product

export interface ProductQuery {
  category?: string;
  q?: string;
  tag?: string;
}

export function getCategories(): Promise<Category[]> {
  return useMock ? delay(categories) : http('/categories');
}

export function getProducts(query: ProductQuery = {}): Promise<Product[]> {
  if (!useMock) {
    const params = new URLSearchParams(Object.entries(query).filter(([, v]) => v) as [string, string][]);
    return http(`/products?${params}`);
  }
  const q = query.q?.trim().toLowerCase();
  return delay(
    products.filter(
      (p) =>
        (!query.category || p.categoryId === query.category) &&
        (!query.tag || p.tags.includes(query.tag)) &&
        (!q || p.name.toLowerCase().includes(q) || p.categoryId.includes(q)),
    ),
  );
}

export function getProduct(slug: string): Promise<Product | undefined> {
  return useMock ? delay(products.find((p) => p.slug === slug)) : http(`/products/${slug}`);
}
