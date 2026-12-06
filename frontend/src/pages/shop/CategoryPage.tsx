import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useProducts, useCategories, sortProducts, type ProductSort } from '@/hooks/useProducts';
import ProductCard from '@/components/ProductCard';

export default function CategoryPage() {
  const { slug } = useParams<{ slug: string }>();
  const { products, loading } = useProducts(slug);
  const { categories } = useCategories();
  const [sort, setSort] = useState<ProductSort>('featured');

  const category = categories.find((c) => c.slug === slug);
  const visible = useMemo(() => sortProducts(products, sort), [products, sort]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <nav className="mb-4 text-xs font-semibold text-earth-500">
        <Link to="/home" className="hover:text-clay-700">Home</Link> <span className="mx-1">/</span>
        <Link to="/shop" className="hover:text-clay-700">Shop</Link> <span className="mx-1">/</span>
        <span className="text-earth-800">{category?.name ?? 'Collection'}</span>
      </nav>

      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-clay-200 via-cream to-gold-100 p-8 sm:p-12">
        <span className="pointer-events-none absolute -right-6 -top-10 font-display text-[8rem] text-clay-300/40">ॐ</span>
        <h1 className="font-display text-3xl text-earth-950 sm:text-4xl">{category?.name ?? 'Collection'}</h1>
        <p className="mt-2 max-w-2xl text-sm text-earth-700 sm:text-base">{category?.description}</p>
      </div>

      <div className="mt-8 mb-5 flex items-center justify-between">
        <p className="text-sm text-earth-600">
          {loading ? 'Loading…' : `${visible.length} ${visible.length === 1 ? 'piece' : 'pieces'}`}
        </p>
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as ProductSort)}
          className="input-field w-auto !py-2 text-sm font-bold"
          aria-label="Sort products"
        >
          <option value="featured">Featured</option>
          <option value="price-asc">Price: Low to High</option>
          <option value="price-desc">Price: High to Low</option>
          <option value="newest">Newest First</option>
          <option value="name-asc">Name: A to Z</option>
        </select>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="aspect-[3/4] animate-pulse rounded-2xl bg-clay-100" />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <div className="card p-12 text-center">
          <p className="font-display text-2xl text-earth-800">This collection is being crafted</p>
          <p className="mt-2 text-sm text-earth-600">New pieces arrive every week — check back soon.</p>
          <Link to="/shop" className="btn-primary mt-6">Browse All Products</Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
          {visible.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      )}
    </div>
  );
}
