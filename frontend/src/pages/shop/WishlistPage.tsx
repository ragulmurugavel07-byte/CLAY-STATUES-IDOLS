import { Link } from 'react-router-dom';
import { Heart, ShoppingBag, Trash2 } from 'lucide-react';
import { useWishlist } from '@/contexts/WishlistContext';
import { useCart } from '@/contexts/CartContext';
import { useToast } from '@/contexts/ToastContext';
import { formatINR, effectivePrice } from '@/lib/types';
import { ProductArtwork } from '@/components/ProductArtwork';

export default function WishlistPage() {
  const { items, remove } = useWishlist();
  const { add } = useCart();
  const { showToast } = useToast();

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center">
        <span className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-clay-100 text-clay-700">
          <Heart size={32} />
        </span>
        <h1 className="mt-6 font-display text-3xl text-earth-950">Your wishlist is empty</h1>
        <p className="mt-2 text-earth-600">Tap the heart on any piece you love to save it here.</p>
        <Link to="/shop" className="btn-primary mt-8">Discover Idols</Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <h1 className="section-title">My Wishlist</h1>
      <p className="mt-1 text-sm text-earth-600">{items.length} saved piece{items.length === 1 ? '' : 's'}</p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        {items.map(({ product }) => (
          <div key={product.id} className="card flex gap-4 p-4">
            <Link to={`/product/${product.slug}`} className="h-28 w-28 shrink-0 overflow-hidden rounded-xl">
              <ProductArtwork seed={product.slug} name={product.name} imageUrl={product.images?.[0]} />
            </Link>
            <div className="flex min-w-0 flex-1 flex-col">
              <div className="flex items-start justify-between gap-2">
                <Link to={`/product/${product.slug}`} className="font-display text-base text-earth-950 hover:text-clay-700">
                  {product.name}
                </Link>
                <button
                  onClick={() => remove(product.id)}
                  aria-label="Remove from wishlist"
                  className="rounded-full p-1.5 text-earth-400 hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 size={15} />
                </button>
              </div>
              <p className="mt-1 font-extrabold text-clay-800">{formatINR(effectivePrice(product))}</p>
              <p className={`text-xs font-bold ${product.stock > 0 ? 'text-green-600' : 'text-red-500'}`}>
                {product.stock > 0 ? 'In stock' : 'Out of stock'}
              </p>
              <div className="mt-auto pt-2">
                <button
                  onClick={() => {
                    if (product.stock === 0) {
                      showToast('This piece is out of stock', 'info');
                      return;
                    }
                    add(product);
                    showToast(`${product.name} added to cart`);
                  }}
                  disabled={product.stock === 0}
                  className="btn-primary !px-4 !py-2 text-xs"
                >
                  <ShoppingBag size={14} /> Add to Cart
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
