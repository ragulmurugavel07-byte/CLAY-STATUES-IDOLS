import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Heart,
  Minus,
  Package,
  Plus,
  Ruler,
  ShieldCheck,
  ShoppingBag,
  Truck,
  Weight,
  ZoomIn,
  Bell,
  Leaf,
} from 'lucide-react';
import { apiRequest } from '@/lib/api';
import { useProducts } from '@/hooks/useProducts';
import { useProductReviews, averageRating } from '@/hooks/useProductReviews';
import { useRecentlyViewed } from '@/hooks/useRecentlyViewed';
import { useCart } from '@/contexts/CartContext';
import { useWishlist } from '@/contexts/WishlistContext';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { formatINR, effectivePrice, discountPercent, type Product } from '@/lib/types';
import { ProductArtwork } from '@/components/ProductArtwork';
import { StarRating } from '@/components/StarRating';
import ProductCard from '@/components/ProductCard';

const ART_VIEWS = ['Front View', 'Detail View', 'Alternate Angle'];

export default function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { products, loading } = useProducts();
  const { add } = useCart();
  const wishlist = useWishlist();
  const { user } = useAuth();
  const { showToast } = useToast();
  const { recent, trackView } = useRecentlyViewed();

  const product = useMemo(() => products.find((p) => p.slug === slug), [products, slug]);
  const { reviews, refetch } = useProductReviews(product?.id);

  const [quantity, setQuantity] = useState(1);
  const [viewIndex, setViewIndex] = useState(0);
  const [zooming, setZooming] = useState(false);
  const [zoomPos, setZoomPos] = useState({ x: 50, y: 50 });
  const [notifyEmail, setNotifyEmail] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const trackedRef = useRef<string | null>(null);

  useEffect(() => {
    setQuantity(1);
    setViewIndex(0);
  }, [slug]);

  useEffect(() => {
    if (product && trackedRef.current !== product.id) {
      trackedRef.current = product.id;
      trackView(product);
    }
  }, [product, trackView]);

  const related = useMemo(
    () =>
      product
        ? products
            .filter((p) => p.id !== product.id && (!product.category_slug || p.category_slug === product.category_slug))
            .slice(0, 4)
        : [],
    [products, product]
  );

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16">
        <div className="grid gap-10 lg:grid-cols-2">
          <div className="aspect-square animate-pulse rounded-3xl bg-clay-100" />
          <div className="space-y-4">
            <div className="h-8 w-3/4 animate-pulse rounded bg-clay-100" />
            <div className="h-5 w-1/3 animate-pulse rounded bg-clay-100" />
            <div className="h-24 w-full animate-pulse rounded bg-clay-100" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center">
        <p className="font-display text-4xl text-earth-900">Piece not found</p>
        <p className="mt-3 text-earth-600">This idol may have been sold or the link is incorrect.</p>
        <Link to="/shop" className="btn-primary mt-8">Browse All Products</Link>
      </div>
    );
  }

  const price = effectivePrice(product);
  const pct = discountPercent(product);
  const inWishlist = wishlist.contains(product.id);
  const avg = averageRating(reviews);
  const views = product.images.length > 0 ? product.images : ART_VIEWS;

  const handleZoomMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setZoomPos({
      x: ((e.clientX - rect.left) / rect.width) * 100,
      y: ((e.clientY - rect.top) / rect.height) * 100,
    });
  };

  const addToCart = (thenBuyNow = false) => {
    if (product.stock === 0) return;
    add(product, quantity);
    if (thenBuyNow) navigate('/checkout');
    else showToast(`${product.name} added to cart`);
  };

  const handleNotify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!notifyEmail.includes('@')) {
      showToast('Please enter a valid email address', 'error');
      return;
    }
    try {
      await apiRequest('/api/notifications', {
        method: 'POST',
        body: JSON.stringify({
          product_id: product.id,
          email: notifyEmail.trim().toLowerCase(),
        }),
      });
      showToast("You're on the list! We'll email you when it's back.");
      setNotifyEmail('');
    } catch {
      showToast('Could not save your request. Please try again.', 'error');
    }
  };

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      showToast('Please sign in to write a review', 'info');
      navigate('/signin');
      return;
    }
    if (reviewComment.trim().length < 5) {
      showToast('Please write a few words about the product', 'error');
      return;
    }
    setSubmittingReview(true);
    try {
      await apiRequest('/api/reviews', {
        method: 'POST',
        body: JSON.stringify({
          product_id: product.id,
          rating: reviewRating,
          title: reviewTitle.trim(),
          comment: reviewComment.trim(),
        }),
      });
      showToast('Thank you for your review!');
      setReviewTitle('');
      setReviewComment('');
      setReviewRating(5);
      void refetch();
    } catch {
      showToast('Could not submit review. Please try again.', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <nav className="mb-6 text-xs font-semibold text-earth-500">
        <Link to="/home" className="hover:text-clay-700">Home</Link> <span className="mx-1">/</span>
        <Link to="/shop" className="hover:text-clay-700">Shop</Link>
        <span className="mx-1">/</span>
        <span className="text-earth-800">{product.name}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-2">
        {/* Gallery */}
        <div>
          <div
            className="relative aspect-square cursor-zoom-in overflow-hidden rounded-3xl shadow-card"
            onMouseEnter={() => setZooming(true)}
            onMouseLeave={() => setZooming(false)}
            onMouseMove={handleZoomMove}
          >
            <div
              className="h-full w-full transition-transform duration-200"
              style={
                zooming
                  ? {
                      transform: 'scale(1.8)',
                      transformOrigin: `${zoomPos.x}% ${zoomPos.y}%`,
                    }
                  : undefined
              }
            >
              <ProductArtwork
                seed={`${product.slug}-${viewIndex}`}
                name={product.name}
                imageUrl={product.images[viewIndex] ?? product.images[0]}
              />
            </div>
            <span className="absolute bottom-4 right-4 flex items-center gap-1.5 rounded-full bg-white/85 px-3 py-1.5 text-xs font-bold text-earth-700 shadow">
              <ZoomIn size={13} /> Hover to zoom
            </span>
          </div>
          <div className="mt-4 flex gap-3">
            {views.map((_v, i) => (
              <button
                key={i}
                onClick={() => setViewIndex(i)}
                className={`h-20 w-20 overflow-hidden rounded-xl border-2 transition-all ${
                  viewIndex === i ? 'border-clay-600 shadow-card' : 'border-transparent opacity-70 hover:opacity-100'
                }`}
                aria-label={`View ${i + 1}`}
              >
                <ProductArtwork
                  seed={`${product.slug}-${i}`}
                  name={product.name}
                  imageUrl={product.images.length > 0 ? product.images[i] : null}
                />
              </button>
            ))}
          </div>
        </div>

        {/* Details */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
          <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-clay-600">
            {product.deity ?? 'Handmade Clay Art'}
          </p>
          <h1 className="mt-2 font-display text-3xl text-earth-950 sm:text-4xl">{product.name}</h1>

          <div className="mt-3 flex items-center gap-3">
            <StarRating rating={avg} showValue />
            <span className="text-sm text-earth-500">({reviews.length} review{reviews.length === 1 ? '' : 's'})</span>
          </div>

          <div className="mt-5 flex flex-wrap items-baseline gap-3">
            <span className="font-display text-4xl text-clay-800">{formatINR(price)}</span>
            {pct && (
              <>
                <span className="text-xl text-earth-400 line-through">{formatINR(product.price)}</span>
                <span className="badge bg-green-100 text-green-800">Save {pct}%</span>
              </>
            )}
          </div>
          <p className="mt-1 text-xs text-earth-500">Inclusive of all taxes</p>

          <p className="mt-5 text-sm leading-relaxed text-earth-700 sm:text-base">{product.description}</p>

          {/* Specs */}
          <div className="mt-6 grid grid-cols-2 gap-3">
            {[
              { icon: Ruler, label: 'Size', value: product.size },
              { icon: Weight, label: 'Weight', value: product.weight },
              { icon: Leaf, label: 'Material', value: product.material },
              { icon: Package, label: 'In Stock', value: product.stock > 0 ? `${product.stock} pieces` : 'Out of stock' },
            ].map(({ icon: Icon, label, value }) => (
              <div key={label} className="flex items-start gap-2.5 rounded-xl bg-clay-50 p-3">
                <Icon size={16} className="mt-0.5 shrink-0 text-clay-600" />
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wide text-earth-500">{label}</p>
                  <p className="text-sm font-semibold text-earth-900">{value}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Actions */}
          {product.stock > 0 ? (
            <>
              <div className="mt-7 flex items-center gap-4">
                <div className="flex items-center rounded-full border-2 border-clay-200">
                  <button
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="p-2.5 text-clay-700 hover:text-clay-900"
                    aria-label="Decrease quantity"
                  >
                    <Minus size={16} />
                  </button>
                  <span className="w-10 text-center font-extrabold">{quantity}</span>
                  <button
                    onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                    className="p-2.5 text-clay-700 hover:text-clay-900"
                    aria-label="Increase quantity"
                  >
                    <Plus size={16} />
                  </button>
                </div>
                <button
                  onClick={() => wishlist.toggle(product)}
                  className={`rounded-full border-2 p-3 transition-all hover:scale-105 ${
                    inWishlist ? 'border-clay-600 bg-clay-600 text-white' : 'border-clay-200 text-clay-700'
                  }`}
                  aria-label="Toggle wishlist"
                >
                  <Heart size={18} className={inWishlist ? 'fill-white' : ''} />
                </button>
              </div>

              <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                <button onClick={() => addToCart(false)} className="btn-secondary flex-1">
                  <ShoppingBag size={17} /> Add to Cart
                </button>
                <button onClick={() => addToCart(true)} className="btn-primary flex-1">
                  Buy Now
                </button>
              </div>
            </>
          ) : (
            <form onSubmit={handleNotify} className="mt-7 rounded-2xl border border-clay-200 bg-clay-50 p-5">
              <p className="flex items-center gap-2 font-display text-lg text-earth-900">
                <Bell size={17} className="text-clay-600" /> Out of stock — notify me
              </p>
              <p className="mt-1 text-sm text-earth-600">We'll email you the moment artisans restock this piece.</p>
              <div className="mt-3 flex gap-2">
                <input
                  type="email"
                  value={notifyEmail}
                  onChange={(e) => setNotifyEmail(e.target.value)}
                  placeholder="Your email"
                  className="input-field"
                  required
                />
                <button type="submit" className="btn-primary !px-5">Notify</button>
              </div>
            </form>
          )}

          {/* Trust */}
          <div className="mt-7 grid grid-cols-3 gap-3 border-t border-earth-100 pt-6 text-center">
            {[
              { icon: Truck, label: 'Free ship ₹1,999+' },
              { icon: ShieldCheck, label: 'Damage-safe pack' },
              { icon: Leaf, label: 'Eco immersion safe' },
            ].map(({ icon: Icon, label }) => (
              <div key={label} className="flex flex-col items-center gap-1.5">
                <Icon size={18} className="text-clay-600" />
                <span className="text-[11px] font-bold text-earth-600">{label}</span>
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* Reviews */}
      <section className="mt-16">
        <h2 className="section-title">Customer Reviews</h2>
        <div className="mt-6 grid gap-8 lg:grid-cols-3">
          <div className="space-y-4">
            {reviews.length === 0 ? (
              <p className="text-sm text-earth-600">No reviews yet — be the first to share your experience.</p>
            ) : (
              reviews.slice(0, 4).map((r) => (
                <div key={r.id} className="card p-5">
                  <div className="flex items-center justify-between">
                    <StarRating rating={r.rating} size={14} />
                    <span className="text-xs text-earth-400">{new Date(r.created_at).toLocaleDateString('en-IN')}</span>
                  </div>
                  {r.title && <p className="mt-2 font-bold text-earth-950">{r.title}</p>}
                  <p className="mt-1 text-sm text-earth-700">{r.comment}</p>
                  <p className="mt-2 text-xs font-bold text-clay-600">— {r.user_name}</p>
                </div>
              ))
            )}

            <form onSubmit={submitReview} className="card p-5">
              <h3 className="font-display text-lg">Write a Review</h3>
              <div className="mt-3 flex gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setReviewRating(n)}
                    aria-label={`${n} star`}
                    className={`text-2xl transition-transform hover:scale-110 ${n <= reviewRating ? 'text-gold-500' : 'text-earth-200'}`}
                  >
                    ★
                  </button>
                ))}
              </div>
              <input
                value={reviewTitle}
                onChange={(e) => setReviewTitle(e.target.value)}
                placeholder="Review title (optional)"
                className="input-field mt-3"
              />
              <textarea
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="How was the craftsmanship, packing, delivery?"
                rows={3}
                className="input-field mt-3"
              />
              <button type="submit" disabled={submittingReview} className="btn-primary mt-3 w-full !py-2.5">
                {submittingReview ? 'Submitting…' : user ? 'Submit Review' : 'Sign in to Review'}
              </button>
            </form>
          </div>

          {/* Related */}
          <div className="lg:col-span-2">
            <h3 className="mb-4 font-display text-xl">You May Also Like</h3>
            <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
              {related.map((p) => <ProductCard key={p.id} product={p} />)}
            </div>

            {recent.length > 1 && (
              <>
                <h3 className="mb-4 mt-10 font-display text-xl">Recently Viewed</h3>
                <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
                  {recent
                    .filter((p) => p.id !== product.id)
                    .slice(0, 4)
                    .map((p: Product) => <ProductCard key={p.id} product={p} />)}
                </div>
              </>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
