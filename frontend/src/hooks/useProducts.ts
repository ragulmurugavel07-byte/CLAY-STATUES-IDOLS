import { useEffect, useState } from 'react';
import { apiRequest } from '@/lib/api';
import type { Category, Product } from '@/lib/types';

export function useCategories() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<Category[]>('/api/categories')
      .then((data) => {
        setCategories(data);
      })
      .catch(() => {
        setCategories([]);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  return { categories, loading };
}

export type ProductSort =
  | 'featured'
  | 'price-asc'
  | 'price-desc'
  | 'newest'
  | 'name-asc';

export function sortProducts(list: Product[], sort: ProductSort): Product[] {
  const arr = [...list];
  switch (sort) {
    case 'price-asc':
      return arr.sort((a, b) => effective(a) - effective(b));
    case 'price-desc':
      return arr.sort((a, b) => effective(b) - effective(a));
    case 'newest':
      return arr.sort((a, b) => b.created_at.localeCompare(a.created_at));
    case 'name-asc':
      return arr.sort((a, b) => a.name.localeCompare(b.name));
    default:
      return arr.sort(
        (a, b) => Number(b.is_featured) - Number(a.is_featured) || Number(b.is_best_seller) - Number(a.is_best_seller)
      );
  }
}

function effective(p: Product): number {
  return p.discount_price != null && p.discount_price < p.price ? p.discount_price : p.price;
}

export function useProducts(categorySlug?: string) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const qs = categorySlug ? `?category=${encodeURIComponent(categorySlug)}` : '';
    apiRequest<Product[]>(`/api/products${qs}`)
      .then((data) => {
        setProducts(data);
      })
      .catch(() => {
        setProducts([]);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [categorySlug]);

  return { products, loading };
}
