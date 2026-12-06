import { useCallback, useEffect, useState } from 'react';
import type { Product } from '@/lib/types';

const RECENT_KEY = 'clay-store-recent';
const MAX_RECENT = 8;

export function useRecentlyViewed() {
  const [recent, setRecent] = useState<Product[]>(() => {
    try {
      const raw = localStorage.getItem(RECENT_KEY);
      return raw ? (JSON.parse(raw) as Product[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem(RECENT_KEY, JSON.stringify(recent.slice(0, MAX_RECENT)));
  }, [recent]);

  const trackView = useCallback((product: Product) => {
    setRecent((prev) => [product, ...prev.filter((p) => p.id !== product.id)].slice(0, MAX_RECENT));
  }, []);

  return { recent, trackView };
}
