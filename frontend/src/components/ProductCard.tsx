import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Heart, ShoppingBag } from 'lucide-react';
import type { Product } from '@/lib/types';
import { formatINR, effectivePrice, discountPercent } from '@/lib/types';
import { useCart } from '@/contexts/CartContext';
import { useWishlist } from '@/contexts/WishlistContext';
import { useToast } from '@/contexts/ToastContext';
import { ProductArtwork } from '@/components/ProductArtwork';

export default function ProductCard({ product }: { product: Product }) {
  const { add } = useCart();
  const wishlist = useWishlist();
  const { showToast } = useToast();
  const price = effectivePrice(product);
  const pct = discountPercent(product);
  const inWishlist = wishlist.contains(product.id);

  const handleAdd = () => {
    if (product.stock === 0) return;
    add(product);
    showToast(`${product.name} added to cart`);
  };

  const handleWishlist = () => {
    wishlist.toggle(product);
    showToast(inWishlist ? 'Removed from wishlist' : 'Added to wishlist', 'info');
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.4 }}
      className="group relative flex flex-col overflow-hidden rounded-sm border border-transparent bg-white shadow-[0_1px_4px_rgba(15,17,17,.14)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_8px_20px_rgba(15,17,17,.18)]"
    >
      <Link to={`/product/${product.slug}`} className="relative block aspect-square overflow-hidden">
        <div className="h-full w-full transition-transform duration-500 group-hover:scale-105">
          <ProductArtwork seed={product.slug} name={product.name} imageUrl={product.images?.[0]} />
        </div>
        <div className="absolute left-3 top-3 flex flex-col gap-2">
          {pct && (
            <span className="badge bg-clay-700 text-white shadow">-{pct}%</span>
          )}
          {product.is_best_seller && <span className="badge bg-gold-400 text-earth-950 shadow">Bestseller</span>}
          {product.is_new_arrival && <span className="badge bg-white/90 text-clay-800 shadow">New</span>}
        </div>
        {product.stock === 0 && (
          <div className="absolute inset-0 flex items-center justify-center bg-earth-950/50">
            <span className="badge bg-white text-clay-800">Out of Stock</span>
          </div>
        )}
      </Link>

      <button
        onClick={handleWishlist}
        aria-label={inWishlist ? 'Remove from wishlist' : 'Add to wishlist'}
        className="absolute right-3 top-3 rounded-full bg-white/90 p-2 shadow transition-all hover:scale-110 hover:bg-white"
      >
        <Heart
          size={16}
          className={inWishlist ? 'fill-clay-600 text-clay-600' : 'text-earth-600'}
        />
      </button>

      <div className="flex flex-1 flex-col p-4">
        <p className="text-xs font-bold uppercase tracking-wider text-clay-600">{product.deity ?? 'Handmade Clay Art'}</p>
        <Link
          to={`/product/${product.slug}`}
          className="mt-1 line-clamp-2 font-display text-lg leading-snug text-earth-950 transition-colors hover:text-clay-700"
        >
          {product.name}
        </Link>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="text-lg font-extrabold text-earth-950">{formatINR(price)}</span>
          {pct && <span className="text-sm text-earth-400 line-through">{formatINR(product.price)}</span>}
        </div>
        <div className="mt-auto pt-3">
          <button
            onClick={handleAdd}
            disabled={product.stock === 0}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[#ffd814] px-4 py-2.5 text-xs font-extrabold text-[#0f1111] shadow-[0_2px_5px_rgba(213,217,217,.5)] transition-colors hover:bg-[#f7ca00] sm:text-sm"
          >
            <ShoppingBag size={15} />
            {product.stock === 0 ? 'Notify Me' : 'Add to Cart'}
          </button>
        </div>
      </div>
    </motion.div>
  );
}
