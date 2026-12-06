import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Product, WishlistLine } from '@/lib/types';

const WISHLIST_KEY = 'clay-store-wishlist';

interface WishlistContextValue {
  items: WishlistLine[];
  productIds: Set<string>;
  toggle: (product: Product) => void;
  remove: (productId: string) => void;
  contains: (productId: string) => boolean;
  clear: () => void;
}

const WishlistContext = createContext<WishlistContextValue | undefined>(undefined);

function loadWishlist(): WishlistLine[] {
  try {
    const raw = localStorage.getItem(WISHLIST_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as WishlistLine[];
    return Array.isArray(parsed) ? parsed.filter((l) => l.product) : [];
  } catch {
    return [];
  }
}

export function WishlistProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<WishlistLine[]>(loadWishlist);

  useEffect(() => {
    localStorage.setItem(WISHLIST_KEY, JSON.stringify(items));
  }, [items]);

  const toggle = useCallback((product: Product) => {
    setItems((prev) => {
      if (prev.some((l) => l.product.id === product.id)) {
        return prev.filter((l) => l.product.id !== product.id);
      }
      return [...prev, { product, addedAt: Date.now() }];
    });
  }, []);

  const remove = useCallback((productId: string) => {
    setItems((prev) => prev.filter((l) => l.product.id !== productId));
  }, []);

  const clear = useCallback(() => setItems([]), []);

  const value = useMemo<WishlistContextValue>(() => {
    const productIds = new Set(items.map((l) => l.product.id));
    return {
      items,
      productIds,
      toggle,
      remove,
      contains: (id: string) => productIds.has(id),
      clear,
    };
  }, [items, toggle, remove, clear]);

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}

export function useWishlist(): WishlistContextValue {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error('useWishlist must be used within WishlistProvider');
  return ctx;
}
