import type { Category, Product } from '../types';
import { categories, products } from '../data/catalog';
import { delay, http, useMock } from './client';
import { withChildren } from '../utils/categories';
import { matchesSearch } from '../utils/search';

// Expected backend endpoints:
//   GET /categories                       -> Category[]
//   GET /products?category=&q=&tag=       -> Product[] (category includes its subcategories)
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
  // A top-level category also shows the products in its subcategories.
  const inCategory = query.category ? withChildren(categories, query.category) : undefined;
  return delay(
    products.filter(
      (p) =>
        (!inCategory || inCategory.has(p.categoryId)) &&
        (!query.tag || p.tags.includes(query.tag)) &&
        (!q || matchesSearch(p, q)),
    ),
  );
}

export function getProduct(slug: string): Promise<Product | undefined> {
  return useMock ? delay(products.find((p) => p.slug === slug)) : http(`/products/${slug}`);
}
