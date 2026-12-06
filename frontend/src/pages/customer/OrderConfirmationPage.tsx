import { Link, useLocation } from 'react-router-dom';
import { CheckCircle2, Package, Truck, PartyPopper } from 'lucide-react';
import type { Order } from '@/lib/types';
import { formatINR, orderStatusLabel } from '@/lib/types';

export default function OrderConfirmationPage() {
  const location = useLocation();
  const order = (location.state as { order?: Order } | null)?.order;

  if (!order) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center">
        <h1 className="font-display text-3xl text-earth-950">Order confirmation unavailable</h1>
        <p className="mt-2 text-earth-600">Check My Orders if you were signed in, or contact support with your order number.</p>
        <Link to="/shop" className="btn-primary mt-8">Continue Shopping</Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      <div className="card p-8 text-center sm:p-10">
        <span className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-green-100">
          <PartyPopper size={34} className="text-green-600" />
        </span>
        <h1 className="mt-6 font-display text-3xl text-earth-950">Thank you, {order.customer_name.split(' ')[0]}!</h1>
        <p className="mt-2 text-earth-600">
          Your order has been placed. Our artisans are preparing your pieces with love.
        </p>

        <div className="mt-6 inline-flex flex-col items-center rounded-2xl bg-clay-50 px-8 py-4">
          <span className="text-xs font-bold uppercase tracking-widest text-earth-500">Order Number</span>
          <span className="font-display text-2xl text-clay-800">{order.order_number}</span>
        </div>

        <dl className="mt-8 space-y-2.5 border-t border-earth-100 pt-6 text-left text-sm">
          <div className="flex justify-between"><dt className="text-earth-600">Items subtotal</dt><dd className="font-bold">{formatINR(order.subtotal)}</dd></div>
          <div className="flex justify-between"><dt className="text-earth-600">Shipping</dt><dd className="font-bold">{order.shipping === 0 ? 'FREE' : formatINR(order.shipping)}</dd></div>
          {order.discount > 0 && (
            <div className="flex justify-between text-green-600"><dt>Discount {order.coupon_code ? `(${order.coupon_code})` : ''}</dt><dd className="font-bold">−{formatINR(order.discount)}</dd></div>
          )}
          <div className="flex justify-between border-t border-earth-100 pt-3 text-base">
            <dt className="font-display font-bold">Total</dt><dd className="font-extrabold text-clay-800">{formatINR(order.total)}</dd>
          </div>
          <div className="flex justify-between pt-1">
            <dt className="text-earth-600">Payment</dt>
            <dd className="font-bold">
              {order.payment_method === 'cod' ? 'Cash on Delivery' : 'Online (Razorpay)'} — {order.payment_status === 'paid' ? 'Paid' : 'Pending'}
            </dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-earth-600">Deliver to</dt>
            <dd className="max-w-[60%] text-right font-semibold">
              {order.address_line1}, {order.city}, {order.state} — {order.pincode}
            </dd>
          </div>
        </dl>

        <div className="mt-8 grid gap-3 sm:grid-cols-3">
          {[
            { icon: CheckCircle2, label: orderStatusLabel[order.status] },
            { icon: Package, label: 'Packing with care' },
            { icon: Truck, label: 'Ships in 2–4 days' },
          ].map(({ icon: Icon, label }) => (
            <div key={label} className="flex flex-col items-center gap-1.5 rounded-xl bg-earth-50 p-3">
              <Icon size={18} className="text-clay-600" />
              <span className="text-xs font-bold text-earth-700">{label}</span>
            </div>
          ))}
        </div>

        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link to="/shop" className="btn-primary">Continue Shopping</Link>
          <Link to="/orders" className="btn-secondary">Track My Orders</Link>
        </div>
      </div>
    </div>
  );
}
