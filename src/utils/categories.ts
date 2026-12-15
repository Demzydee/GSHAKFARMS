// Categories come in two levels: a few top-level groups (e.g. "Fresh farm produce", "Farm supplies") and
// subcategories under them (e.g. "Peppers"). Products sit in either. These helpers work on a flat list.
import type { Category } from '../types';

type Cat = Pick<Category, 'id' | 'parentId'>;

/** Categories with no parent, in list order. */
export const topLevel = <C extends Cat>(cats: C[]): C[] => cats.filter((c) => !c.parentId || !cats.some((p) => p.id === c.parentId));

/** Direct subcategories of a category, in list order. */
export const childrenOf = <C extends Cat>(cats: C[], id: string): C[] => cats.filter((c) => c.parentId === id);

/** The category and all its subcategories: what "show this category" should include. */
export const withChildren = (cats: Cat[], id: string): Set<string> => new Set([id, ...childrenOf(cats, id).map((c) => c.id)]);

/** The list in menu order: each top-level category followed by its subcategories. */
export const treeOrder = <C extends Cat>(cats: C[]): C[] => topLevel(cats).flatMap((t) => [t, ...childrenOf(cats, t.id)]);

/** The top-level group a category belongs to (itself when it is top-level). */
export const rootOf = <C extends Cat>(cats: C[], id: string | undefined): C | undefined => {
  const c = cats.find((x) => x.id === id);
  return c?.parentId ? cats.find((x) => x.id === c.parentId) ?? c : c;
};
