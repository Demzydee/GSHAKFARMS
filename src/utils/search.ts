// Shop search, shared by the server and the built-in sample data. Matches the product name, its description and its
// category id, ignoring case and spaces, so "blueband" finds "Blue Band" and "butter" finds a spread described as one.
import type { Product } from '../types';

const squash = (s: string) => s.toLowerCase().replace(/\s+/g, '');

export function matchesSearch(p: Pick<Product, 'name' | 'description' | 'categoryId'>, q: string): boolean {
  const needle = squash(q);
  if (!needle) return true;
  return [p.name, p.description, p.categoryId].some((field) => squash(field ?? '').includes(needle));
}
