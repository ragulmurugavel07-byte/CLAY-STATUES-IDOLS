import { Link } from 'react-router-dom';
import { Truck } from 'lucide-react';
import {
  formatINR,
  getOrderStepIndex,
  orderStatusFlow,
  orderStatusLabel,
  type Order,
  type OrderStatus,
} from '@/lib/types';

export default function OrderTrackingCard({ order, highlight = false }: { order: Order; highlight?: boolean }) {
  const currentIndex = getOrderStepIndex(order.status);
  const cancelled = order.status === 'cancelled';

  return (
    <div className={`card p-5 ${highlight ? 'border-2 border-clay-500' : ''}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-display text-lg text-earth-950">{order.order_number}</p>
          <p className="text-xs text-earth-500">
            {new Date(order.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className={`badge ${order.payment_status === 'paid' ? 'bg-green-100 text-green-800' : 'bg-gold-100 text-earth-800'}`}>
            {order.payment_method === 'cod' ? 'COD' : 'Online'} • {order.payment_status}
          </span>
          <span className="badge bg-clay-100 text-clay-800">{orderStatusLabel[order.status] ?? order.status}</span>
        </div>
      </div>

      {/* Progress */}
      {!cancelled ? (
        <div className="mt-5">
          <div className="flex items-center">
            {orderStatusFlow.map((s, i) => (
              <div key={s} className="flex flex-1 items-center last:flex-none">
                <div className="flex flex-col items-center">
                  <span
                    className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-extrabold ${
                      i <= currentIndex ? 'bg-clay-700 text-white' : 'bg-earth-100 text-earth-400'
                    }`}
                  >
                    {i + 1}
                  </span>
                  <span
                    className={`mt-1 hidden text-center text-[10px] font-bold sm:block ${
                      i <= currentIndex ? 'text-clay-700' : 'text-earth-400'
                    }`}
                  >
                    {orderStatusLabel[s]}
                  </span>
                </div>
                {i < orderStatusFlow.length - 1 && (
                  <div className={`mx-1 h-0.5 flex-1 rounded ${i < currentIndex ? 'bg-clay-700' : 'bg-earth-100'}`} />
                )}
              </div>
            ))}
          </div>
          <p className="mt-2 text-xs font-bold text-clay-700 sm:hidden">
            Status: {orderStatusLabel[order.status] ?? order.status}
          </p>
        </div>
      ) : (
        <p className="mt-4 rounded-xl bg-red-50 px-4 py-2 text-sm font-bold text-red-600">
          This order was cancelled. Contact support for help.
        </p>
      )}

      {/* Tracking details */}
      {(order.tracking_carrier || order.tracking_number || order.estimated_delivery || order.tracking_note) && (
        <div className="mt-4 rounded-xl bg-clay-50 p-3.5 text-xs text-earth-800">
          <p className="flex items-center gap-1.5 font-extrabold uppercase tracking-wide text-clay-700">
            <Truck size={13} /> Tracking Details
          </p>
          <div className="mt-1.5 flex flex-wrap gap-x-5 gap-y-1">
            {order.tracking_carrier && (
              <span>
                Carrier: <strong className="text-earth-950">{order.tracking_carrier}</strong>
              </span>
            )}
            {order.tracking_number && (
              <span>
                Tracking ID: <strong className="text-earth-950">{order.tracking_number}</strong>
              </span>
            )}
            {order.estimated_delivery && (
              <span>
                Est. Delivery: <strong className="text-earth-950">{order.estimated_delivery}</strong>
              </span>
            )}
          </div>
          {order.tracking_note && <p className="mt-1 text-earth-700">{order.tracking_note}</p>}
        </div>
      )}

      {order.tracking_history && order.tracking_history.length > 0 && (
        <div className="mt-3 space-y-1 border-l-2 border-clay-200 pl-3 text-xs text-earth-600">
          {[...order.tracking_history].reverse().slice(0, 4).map((ev, idx) => (
            <p key={idx}>
              <span className="font-bold text-earth-800">
                {orderStatusLabel[ev.status as OrderStatus] ?? ev.status}
              </span>
              {ev.note ? ` — ${ev.note}` : ''} ·{' '}
              <span className="text-earth-400">
                {new Date(ev.updated_at).toLocaleString('en-IN', {
                  day: 'numeric',
                  month: 'short',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            </p>
          ))}
        </div>
      )}

      {/* Items */}
      <div className="mt-5 space-y-2 border-t border-earth-100 pt-4">
        {(order.order_items ?? []).map((item) => (
          <div key={item.id} className="flex justify-between gap-3 text-sm">
            <Link to={`/product/${item.product_slug}`} className="min-w-0 flex-1 truncate font-semibold text-earth-800 hover:text-clay-700">
              {item.product_name} <span className="text-earth-500">× {item.quantity}</span>
            </Link>
            <span className="shrink-0 font-bold">{formatINR(item.unit_price * item.quantity)}</span>
          </div>
        ))}
      </div>

      <div className="mt-4 flex justify-between border-t border-earth-100 pt-3">
        <span className="font-display font-bold">Total</span>
        <span className="font-extrabold text-clay-800">{formatINR(order.total)}</span>
      </div>
    </div>
  );
}
