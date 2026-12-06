import { Link } from 'react-router-dom';
import { Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { useCart } from '@/contexts/CartContext';
import { formatINR, effectivePrice, FREE_SHIPPING_THRESHOLD } from '@/lib/types';
import { ProductArtwork } from '@/components/ProductArtwork';

export default function CartPage() {
  const { lines, subtotal, shipping, updateQuantity, remove, clear } = useCart();

  if (lines.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center">
        <span className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-clay-100 text-clay-700">
          <ShoppingBag size={32} />
        </span>
        <h1 className="mt-6 font-display text-3xl text-earth-950">Your cart is empty</h1>
        <p className="mt-2 text-earth-600">Fill it with divine handcrafted pieces.</p>
        <Link to="/shop" className="btn-primary mt-8">Start Shopping</Link>
      </div>
    );
  }

  const freeShipRemaining = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  const total = subtotal + shipping;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <h1 className="section-title">Shopping Cart</h1>
      <p className="mt-1 text-sm text-earth-600">{lines.length} item{lines.length === 1 ? '' : 's'} in your cart</p>

      <div className="mt-8 grid gap-8 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          {freeShipRemaining > 0 && (
            <div className="rounded-xl bg-gold-100 px-4 py-3 text-sm font-semibold text-earth-800">
              Add {formatINR(freeShipRemaining)} more for <span className="font-extrabold text-clay-700">free shipping</span>!
            </div>
          )}
          {lines.map(({ product, quantity }) => (
            <div key={product.id} className="card flex gap-4 p-4">
              <Link to={`/product/${product.slug}`} className="h-24 w-24 shrink-0 overflow-hidden rounded-xl">
                <ProductArtwork seed={product.slug} name={product.name} imageUrl={product.images?.[0]} />
              </Link>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <Link to={`/product/${product.slug}`} className="font-display text-base text-earth-950 hover:text-clay-700 sm:text-lg">
                      {product.name}
                    </Link>
                    <p className="mt-0.5 text-xs text-earth-500">{product.size}</p>
                  </div>
                  <button
                    onClick={() => remove(product.id)}
                    aria-label={`Remove ${product.name}`}
                    className="rounded-full p-1.5 text-earth-400 transition-colors hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center rounded-full border border-clay-200">
                    <button
                      onClick={() => updateQuantity(product.id, quantity - 1)}
                      className="p-2 text-clay-700 hover:text-clay-900"
                      aria-label="Decrease quantity"
                    >
                      <Minus size={14} />
                    </button>
                    <span className="w-8 text-center text-sm font-extrabold">{quantity}</span>
                    <button
                      onClick={() => updateQuantity(product.id, quantity + 1)}
                      className="p-2 text-clay-700 hover:text-clay-900"
                      aria-label="Increase quantity"
                    >
                      <Plus size={14} />
                    </button>
                  </div>
                  <p className="font-extrabold text-earth-950">
                    {formatINR(effectivePrice(product) * quantity)}
                  </p>
                </div>
              </div>
            </div>
          ))}
          <div className="flex justify-between">
            <Link to="/shop" className="text-sm font-bold text-clay-700 hover:text-clay-800">
              ← Continue shopping
            </Link>
            <button onClick={clear} className="text-sm font-bold text-red-500 hover:text-red-600">
              Clear cart
            </button>
          </div>
        </div>

        {/* Summary */}
        <div className="card sticky top-32 h-fit p-6">
          <h2 className="font-display text-xl">Order Summary</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-earth-600">Subtotal</dt>
              <dd className="font-bold">{formatINR(subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-earth-600">Shipping</dt>
              <dd className="font-bold">{shipping === 0 ? <span className="text-green-600">FREE</span> : formatINR(shipping)}</dd>
            </div>
            <div className="flex justify-between border-t border-earth-100 pt-3 text-base">
              <dt className="font-display font-bold">Total</dt>
              <dd className="font-extrabold text-clay-800">{formatINR(total)}</dd>
            </div>
          </dl>
          <Link to="/checkout" className="btn-primary mt-6 w-full">Proceed to Checkout</Link>
          <p className="mt-3 text-center text-xs text-earth-500">
            Coupons can be applied at checkout
          </p>
        </div>
      </div>
    </div>
  );
}
