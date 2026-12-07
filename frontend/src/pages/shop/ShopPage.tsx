import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, X } from 'lucide-react';
import { useProducts, sortProducts, type ProductSort } from '@/hooks/useProducts';
import type { Product } from '@/lib/types';
import { formatINR, effectivePrice } from '@/lib/types';
import ProductCard from '@/components/ProductCard';

const sortOptions: Array<{ value: ProductSort; label: string }> = [
  { value: 'featured', label: 'Featured' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'newest', label: 'Newest First' },
  { value: 'name-asc', label: 'Name: A to Z' },
];

export default function ShopPage({ mode }: { mode?: 'festival' }) {
  const [searchParams] = useSearchParams();
  const searchQuery = searchParams.get('q') ?? '';
  const { products, loading } = useProducts();

  const [maxPrice, setMaxPrice] = useState<number>(5000);
  const [sort, setSort] = useState<ProductSort>('featured');
  const [filtersOpen, setFiltersOpen] = useState(false);

  const priceCap = useMemo(() => {
    const cap = Math.max(...products.map((p) => effectivePrice(p)), 1000);
    return Math.ceil(cap / 500) * 500;
  }, [products]);

  const visible: Product[] = useMemo(() => {
    let list = products;
    if (mode === 'festival') list = list.filter((p) => p.is_festival_special);
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          (p.deity ?? '').toLowerCase().includes(q) ||
          p.material.toLowerCase().includes(q)
      );
    }
    list = list.filter((p) => effectivePrice(p) <= maxPrice);
    return sortProducts(list, sort);
  }, [products, mode, searchQuery, maxPrice, sort]);

  const clearFilters = () => {
    setMaxPrice(priceCap);
    setSort('featured');
  };

  const title = mode === 'festival' ? 'Festival Collections' : searchQuery ? `Search: “${searchQuery}”` : 'Shop All Products';
  const hasActiveFilters = maxPrice < priceCap;

  const filterPanel = (
    <div className="space-y-7">
      <div>
        <h3 className="mb-3 text-sm font-extrabold uppercase tracking-wider text-earth-800">Max Price</h3>
        <input
          type="range"
          min={300}
          max={priceCap}
          step={100}
          value={maxPrice}
          onChange={(e) => setMaxPrice(Number(e.target.value))}
          className="w-full"
        />
        <p className="mt-1 text-sm font-bold text-clay-700">Up to {formatINR(maxPrice)}</p>
      </div>
      {hasActiveFilters && (
        <button onClick={clearFilters} className="inline-flex items-center gap-1.5 text-sm font-bold text-red-600 hover:text-red-700">
          <X size={14} /> Clear all filters
        </button>
      )}
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <nav className="mb-4 text-xs font-semibold text-earth-500">
        <Link to="/home" className="hover:text-clay-700">Home</Link> <span className="mx-1">/</span>
        <span className="text-earth-800">{title}</span>
      </nav>
      <h1 className="section-title">{title}</h1>
      <p className="mt-2 text-sm text-earth-600">
        {loading ? 'Loading…' : `${visible.length} beautiful ${visible.length === 1 ? 'piece' : 'pieces'} found`}
      </p>

      <div className="mt-8 flex gap-8">
        {/* Desktop filters */}
        <aside className="hidden w-60 shrink-0 lg:block">
          <div className="card sticky top-32 p-5">{filterPanel}</div>
        </aside>

        <div className="min-w-0 flex-1">
          <div className="mb-5 flex items-center justify-between gap-3">
            <button
              onClick={() => setFiltersOpen(true)}
              className="btn-secondary !px-4 !py-2 text-xs lg:hidden"
            >
              <SlidersHorizontal size={14} /> Filters
            </button>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as ProductSort)}
              className="input-field ml-auto w-auto !py-2 text-sm font-bold"
              aria-label="Sort products"
            >
              {sortOptions.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>

          {loading ? (
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="aspect-[3/4] animate-pulse rounded-2xl bg-clay-100" />
              ))}
            </div>
          ) : visible.length === 0 ? (
            <div className="card p-12 text-center">
              <p className="font-display text-2xl text-earth-800">No pieces match your search</p>
              <p className="mt-2 text-sm text-earth-600">Try clearing filters or a different keyword.</p>
              <button onClick={clearFilters} className="btn-primary mt-6">Clear Filters</button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-3">
              {visible.map((p) => <ProductCard key={p.id} product={p} />)}
            </div>
          )}
        </div>
      </div>

      {/* Mobile filter drawer */}
      {filtersOpen && (
        <div className="fixed inset-0 z-[60] lg:hidden">
          <div className="absolute inset-0 bg-earth-950/40" onClick={() => setFiltersOpen(false)} />
          <div className="absolute bottom-0 left-0 right-0 max-h-[80vh] overflow-y-auto rounded-t-3xl bg-white p-6">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="font-display text-xl">Filters</h2>
              <button onClick={() => setFiltersOpen(false)} aria-label="Close filters"><X size={20} /></button>
            </div>
            {filterPanel}
            <button onClick={() => setFiltersOpen(false)} className="btn-primary mt-6 w-full">
              Show {visible.length} Results
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
