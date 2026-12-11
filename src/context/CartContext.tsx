import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { CartLine, Product, Variant } from '../types';
import { useProducts } from '../api/queries';

// Cart is kept client-side in localStorage. When the backend has a cart API,
// swap the persistence here (load on mount, sync on change) without touching the UI.

export interface ResolvedLine extends CartLine {
  product: Product;
  variant: Variant;
  lineTotal: number;
}

interface CartState {
  lines: CartLine[];
  resolved: ResolvedLine[];
  count: number;
  subtotal: number;
  /** False until the catalogue has loaded, so pages don't briefly show an empty cart. */
  ready: boolean;
  add: (productId: string, variantId: string, qty?: number) => void;
  setQty: (productId: string, variantId: string, qty: number) => void;
  remove: (productId: string, variantId: string) => void;
  clear: () => void;
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
}

const CartContext = createContext<CartState | null>(null);
const KEY = 'gshak.cart';

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(KEY) ?? '[]');
    } catch {
      return [];
    }
  });
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { data: products, isPending } = useProducts();

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(lines));
  }, [lines]);

  const setQty = useCallback((productId: string, variantId: string, qty: number) => {
    setLines((prev) => {
      const rest = prev.filter((l) => !(l.productId === productId && l.variantId === variantId));
      if (qty <= 0) return rest;
      const idx = prev.findIndex((l) => l.productId === productId && l.variantId === variantId);
      const line = { productId, variantId, quantity: qty };
      if (idx === -1) return [...prev, line];
      const next = [...prev];
      next[idx] = line;
      return next;
    });
  }, []);

  const add = useCallback((productId: string, variantId: string, qty = 1) => {
    setLines((prev) => {
      const found = prev.find((l) => l.productId === productId && l.variantId === variantId);
      if (found) return prev.map((l) => (l === found ? { ...l, quantity: l.quantity + qty } : l));
      return [...prev, { productId, variantId, quantity: qty }];
    });
  }, []);

  const remove = useCallback((p: string, v: string) => setQty(p, v, 0), [setQty]);
  const clear = useCallback(() => setLines([]), []);

  const resolved = useMemo<ResolvedLine[]>(
    () =>
      lines.flatMap((l) => {
        const product = products?.find((p) => p.id === l.productId);
        const variant = product?.variants.find((v) => v.id === l.variantId);
        return product && variant ? [{ ...l, product, variant, lineTotal: variant.price * l.quantity }] : [];
      }),
    [lines, products],
  );

  const value: CartState = {
    lines,
    resolved,
    count: resolved.reduce((s, l) => s + l.quantity, 0),
    subtotal: resolved.reduce((s, l) => s + l.lineTotal, 0),
    ready: !isPending,
    add,
    setQty,
    remove,
    clear,
    drawerOpen,
    setDrawerOpen,
  };
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}

export function useQtyInCart(productId: string, variantId?: string) {
  const { lines } = useCart();
  return lines
    .filter((l) => l.productId === productId && (!variantId || l.variantId === variantId))
    .reduce((s, l) => s + l.quantity, 0);
}
