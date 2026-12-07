import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { BadgePercent, CreditCard, Banknote, MapPin, ShieldCheck, User } from 'lucide-react';
import { apiRequest } from '@/lib/api';
import { useCart } from '@/contexts/CartContext';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import {
  formatINR,
  effectivePrice,
  type Coupon,
  type CustomerProfile,
  type Order,
  type ShippingAddress,
} from '@/lib/types';
import { ProductArtwork } from '@/components/ProductArtwork';

const INDIAN_STATES = [
  'Andhra Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Delhi', 'Goa', 'Gujarat', 'Haryana',
  'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra',
  'Odisha', 'Punjab', 'Rajasthan', 'Tamil Nadu', 'Telangana', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
];

export default function CheckoutPage() {
  const navigate = useNavigate();
  const { lines, subtotal, shipping, clear } = useCart();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [address, setAddress] = useState<ShippingAddress>({
    customer_name: user?.full_name ?? '',
    customer_email: user?.email ?? '',
    customer_phone: user?.phone ?? '',
    address_line1: '',
    address_line2: '',
    city: '',
    state: 'West Bengal',
    pincode: '',
  });

  useEffect(() => {
    if (!user) return;
    apiRequest<CustomerProfile>('/api/customer/profile')
      .then((prof) => {
        const def = prof.addresses.find((a) => a.is_default) ?? prof.addresses[0];
        setAddress((prev) => ({
          customer_name: prev.customer_name || def?.full_name || prof.full_name || '',
          customer_email: prev.customer_email || prof.email || '',
          customer_phone: prev.customer_phone || def?.phone || prof.phone || '',
          address_line1: prev.address_line1 || def?.address_line1 || '',
          address_line2: prev.address_line2 || def?.address_line2 || '',
          city: prev.city || def?.city || '',
          state: def?.state || prev.state,
          pincode: prev.pincode || def?.pincode || '',
        }));
      })
      .catch(() => {});
  }, [user]);
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'razorpay'>('cod');
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [couponBusy, setCouponBusy] = useState(false);
  const [placing, setPlacing] = useState(false);

  const discount = appliedCoupon ? computeDiscount(appliedCoupon, subtotal) : 0;
  const total = Math.max(0, subtotal + shipping - discount);

  const setField = (field: keyof ShippingAddress, value: string) =>
    setAddress((prev) => ({ ...prev, [field]: value }));

  const applyCoupon = async () => {
    const code = couponCode.trim().toUpperCase();
    if (!code) return;
    setCouponBusy(true);
    try {
      const coupon = await apiRequest<Coupon>(`/api/coupons/${encodeURIComponent(code)}`);
      if (subtotal < coupon.min_order_value) {
        showToast(`Coupon needs a minimum order of ${formatINR(coupon.min_order_value)}`, 'error');
        return;
      }
      setAppliedCoupon(coupon);
      showToast(`Coupon ${coupon.code} applied — ${coupon.description}`);
    } catch {
      showToast('That coupon code is not valid', 'error');
    } finally {
      setCouponBusy(false);
    }
  };

  const placeOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (lines.length === 0) return;
    if (!/^\d{10}$/.test(address.customer_phone.replace(/\s/g, ''))) {
      showToast('Please enter a valid 10-digit phone number', 'error');
      return;
    }
    if (!/^\d{6}$/.test(address.pincode)) {
      showToast('Please enter a valid 6-digit pincode', 'error');
      return;
    }
    setPlacing(true);

    const orderNumber = `CSI-${Date.now().toString(36).toUpperCase()}`;
    const items = lines.map(({ product, quantity }) => ({
      product_id: product.id,
      product_name: product.name,
      product_slug: product.slug,
      unit_price: effectivePrice(product),
      quantity,
    }));

    try {
      const order = await apiRequest<Order>('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          order_number: orderNumber,
          customer_name: address.customer_name,
          customer_email: address.customer_email,
          customer_phone: address.customer_phone,
          address_line1: address.address_line1,
          address_line2: address.address_line2,
          city: address.city,
          state: address.state,
          pincode: address.pincode,
          subtotal,
          shipping,
          discount,
          total,
          coupon_code: appliedCoupon?.code ?? null,
          payment_method: paymentMethod,
          items,
        }),
      });
      clear();
      navigate('/order-confirmation', { state: { order } });
    } catch {
      setPlacing(false);
      showToast('Could not place the order. Please try again.', 'error');
    }
  };

  if (lines.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center">
        <h1 className="font-display text-3xl text-earth-950">Nothing to check out</h1>
        <p className="mt-2 text-earth-600">Your cart is empty — add some handcrafted pieces first.</p>
        <Link to="/shop" className="btn-primary mt-8">Browse Shop</Link>
      </div>
    );
  }

  const inputValid =
    address.customer_name.trim() &&
    address.customer_email.includes('@') &&
    address.customer_phone.trim() &&
    address.address_line1.trim() &&
    address.city.trim() &&
    address.pincode.trim();

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <h1 className="section-title">Checkout</h1>
      <p className="mt-1 text-sm text-earth-600">Almost there — confirm your details and place the order.</p>

      <form onSubmit={placeOrder} className="mt-8 grid gap-8 lg:grid-cols-5">
        <div className="space-y-8 lg:col-span-3">
          {/* Address */}
          <section className="card p-6">
            <h2 className="flex items-center gap-2 font-display text-xl">
              <MapPin size={18} className="text-clay-600" /> Delivery Address
            </h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="input-label">Full Name *</label>
                <input className="input-field" value={address.customer_name}
                  onChange={(e) => setField('customer_name', e.target.value)} placeholder="Your full name" required />
              </div>
              <div>
                <label className="input-label">Email *</label>
                <input type="email" className="input-field" value={address.customer_email}
                  onChange={(e) => setField('customer_email', e.target.value)} placeholder="you@example.com" required />
              </div>
              <div>
                <label className="input-label">Phone (10 digits) *</label>
                <input className="input-field" value={address.customer_phone}
                  onChange={(e) => setField('customer_phone', e.target.value.replace(/[^\d]/g, '').slice(0, 10))}
                  placeholder="9876543210" inputMode="numeric" required />
              </div>
              <div className="sm:col-span-2">
                <label className="input-label">Address Line 1 *</label>
                <input className="input-field" value={address.address_line1}
                  onChange={(e) => setField('address_line1', e.target.value)} placeholder="House no, street, area" required />
              </div>
              <div className="sm:col-span-2">
                <label className="input-label">Address Line 2</label>
                <input className="input-field" value={address.address_line2}
                  onChange={(e) => setField('address_line2', e.target.value)} placeholder="Landmark (optional)" />
              </div>
              <div>
                <label className="input-label">City *</label>
                <input className="input-field" value={address.city}
                  onChange={(e) => setField('city', e.target.value)} placeholder="City" required />
              </div>
              <div>
                <label className="input-label">State *</label>
                <select className="input-field" value={address.state}
                  onChange={(e) => setField('state', e.target.value)}>
                  {INDIAN_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="input-label">Pincode *</label>
                <input className="input-field" value={address.pincode}
                  onChange={(e) => setField('pincode', e.target.value.replace(/[^\d]/g, '').slice(0, 6))}
                  placeholder="700002" inputMode="numeric" required />
              </div>
            </div>
          </section>

          {/* Payment */}
          <section className="card p-6">
            <h2 className="flex items-center gap-2 font-display text-xl">
              <CreditCard size={18} className="text-clay-600" /> Payment Method
            </h2>
            <div className="mt-5 space-y-3">
              <label className={`flex cursor-pointer items-center gap-4 rounded-xl border-2 p-4 transition-all ${
                paymentMethod === 'cod' ? 'border-clay-600 bg-clay-50' : 'border-earth-100 hover:border-clay-200'}`}>
                <input type="radio" name="payment" checked={paymentMethod === 'cod'} onChange={() => setPaymentMethod('cod')} className="h-4 w-4 text-clay-700" />
                <Banknote size={20} className="text-clay-600" />
                <div className="flex-1">
                  <p className="font-bold text-earth-950">Cash on Delivery</p>
                  <p className="text-xs text-earth-600">Pay in cash when your idols arrive at your door.</p>
                </div>
              </label>
              <label className={`flex cursor-pointer items-center gap-4 rounded-xl border-2 p-4 transition-all ${
                paymentMethod === 'razorpay' ? 'border-clay-600 bg-clay-50' : 'border-earth-100 hover:border-clay-200'}`}>
                <input type="radio" name="payment" checked={paymentMethod === 'razorpay'} onChange={() => setPaymentMethod('razorpay')} className="h-4 w-4 text-clay-700" />
                <CreditCard size={20} className="text-clay-600" />
                <div className="flex-1">
                  <p className="font-bold text-earth-950">Online Payment (Razorpay)</p>
                  <p className="text-xs text-earth-600">UPI, cards, netbanking & wallets — powered by Razorpay test mode.</p>
                </div>
              </label>
            </div>
          </section>
        </div>

        {/* Summary */}
        <aside className="card sticky top-32 h-fit p-6 lg:col-span-2">
          <h2 className="font-display text-xl">Order Summary</h2>
          <div className="mt-4 max-h-56 space-y-3 overflow-y-auto pr-1">
            {lines.map(({ product, quantity }) => (
              <div key={product.id} className="flex items-center gap-3">
                <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg">
                  <ProductArtwork seed={product.slug} name={product.name} imageUrl={product.images?.[0]} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{product.name}</p>
                  <p className="text-xs text-earth-500">Qty {quantity}</p>
                </div>
                <p className="text-sm font-bold">{formatINR(effectivePrice(product) * quantity)}</p>
              </div>
            ))}
          </div>

          {/* Coupon */}
          <div className="mt-5 border-t border-earth-100 pt-4">
            <label className="input-label flex items-center gap-1.5">
              <BadgePercent size={14} className="text-clay-600" /> Coupon Code
            </label>
            {appliedCoupon ? (
              <div className="flex items-center justify-between rounded-xl bg-green-50 px-4 py-2.5 text-sm">
                <span className="font-bold text-green-700">{appliedCoupon.code} applied</span>
                <button type="button" onClick={() => setAppliedCoupon(null)} className="font-bold text-red-500 hover:text-red-600">
                  Remove
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <input className="input-field" value={couponCode} onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                  placeholder="e.g. WELCOME10" />
                <button type="button" onClick={applyCoupon} disabled={couponBusy} className="btn-secondary !px-4 !py-2 text-xs">
                  {couponBusy ? '…' : 'Apply'}
                </button>
              </div>
            )}
          </div>

          <dl className="mt-4 space-y-2.5 border-t border-earth-100 pt-4 text-sm">
            <div className="flex justify-between"><dt className="text-earth-600">Subtotal</dt><dd className="font-bold">{formatINR(subtotal)}</dd></div>
            <div className="flex justify-between"><dt className="text-earth-600">Shipping</dt><dd className="font-bold">{shipping === 0 ? <span className="text-green-600">FREE</span> : formatINR(shipping)}</dd></div>
            {discount > 0 && (
              <div className="flex justify-between text-green-600"><dt>Discount</dt><dd className="font-bold">−{formatINR(discount)}</dd></div>
            )}
            <div className="flex justify-between border-t border-earth-100 pt-3 text-base">
              <dt className="font-display font-bold">Total</dt><dd className="font-extrabold text-clay-800">{formatINR(total)}</dd>
            </div>
          </dl>

          <button type="submit" disabled={placing || !inputValid} className="btn-primary mt-6 w-full">
            {placing ? 'Placing Order…' : `Place Order — ${formatINR(total)}`}
          </button>
          <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-earth-500">
            <ShieldCheck size={13} /> Secure checkout • Guest orders welcome
          </p>
          {!user && (
            <p className="mt-1 text-center text-xs text-earth-500">
              <Link to="/signin" className="font-bold text-clay-700 hover:underline">Sign in</Link> to save this order to your account
            </p>
          )}
          <p className="mt-2 flex items-center justify-center gap-1.5 text-xs text-earth-500">
            <User size={13} /> Orders are tracked by order number for guests
          </p>
        </aside>
      </form>
    </div>
  );
}

function computeDiscount(coupon: Coupon, subtotal: number): number {
  if (subtotal < coupon.min_order_value) return 0;
  let amount =
    coupon.discount_type === 'percent' ? (subtotal * coupon.discount_value) / 100 : coupon.discount_value;
  if (coupon.max_discount != null) amount = Math.min(amount, coupon.max_discount);
  return Math.min(Math.round(amount), subtotal);
}
