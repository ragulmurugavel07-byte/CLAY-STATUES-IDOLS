import { useState } from 'react';
import { Truck } from 'lucide-react';
import { apiRequest } from '@/lib/api';
import { useToast } from '@/contexts/ToastContext';
import { formatINR, orderStatusLabel, type Order, type OrderStatus } from '@/lib/types';

const STATUSES: OrderStatus[] = [
  'placed',
  'confirmed',
  'processing',
  'shipped',
  'out_for_delivery',
  'delivered',
  'cancelled',
];

interface TrackingDraft {
  tracking_carrier: string;
  tracking_number: string;
  estimated_delivery: string;
  tracking_note: string;
}

export default function AdminOrders({ orders, onChanged }: { orders: Order[]; onChanged: () => void }) {
  const { showToast } = useToast();
  const [filter, setFilter] = useState<'all' | OrderStatus>('all');
  const [expanded, setExpanded] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, TrackingDraft>>({});
  const [savingId, setSavingId] = useState<string | null>(null);

  const visible = filter === 'all' ? orders : orders.filter((o) => o.status === filter);

  const toggleExpand = (o: Order) => {
    if (expanded === o.id) {
      setExpanded(null);
      return;
    }
    setExpanded(o.id);
    setDrafts((prev) => ({
      ...prev,
      [o.id]: prev[o.id] ?? {
        tracking_carrier: o.tracking_carrier ?? '',
        tracking_number: o.tracking_number ?? '',
        estimated_delivery: o.estimated_delivery ?? '',
        tracking_note: o.tracking_note ?? '',
      },
    }));
  };

  const updateStatus = async (order: Order, status: OrderStatus) => {
    const payment_status =
      status === 'delivered' && order.payment_method === 'cod' ? 'paid' : order.payment_status;
    try {
      await apiRequest(`/api/admin/orders/${order.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status, payment_status }),
      });
      showToast(`${order.order_number} marked ${orderStatusLabel[status]}`);
      onChanged();
    } catch {
      showToast('Could not update the order', 'error');
    }
  };

  const saveTracking = async (order: Order) => {
    const draft = drafts[order.id];
    if (!draft) return;
    setSavingId(order.id);
    try {
      await apiRequest(`/api/admin/orders/${order.id}`, {
        method: 'PATCH',
        body: JSON.stringify(draft),
      });
      showToast(`Tracking details saved for ${order.order_number}`);
      onChanged();
    } catch {
      showToast('Could not save tracking details', 'error');
    } finally {
      setSavingId(null);
    }
  };

  const setDraft = (id: string, key: keyof TrackingDraft, value: string) => {
    setDrafts((prev) => ({
      ...prev,
      [id]: { ...(prev[id] ?? { tracking_carrier: '', tracking_number: '', estimated_delivery: '', tracking_note: '' }), [key]: value },
    }));
  };

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <h2 className="mr-3 font-display text-2xl">Orders</h2>
        {(['all', ...STATUSES] as const).map((s) => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
              filter === s ? 'bg-clay-700 text-white' : 'bg-clay-50 text-earth-700 hover:bg-clay-100'
            }`}
          >
            {s === 'all' ? 'All' : orderStatusLabel[s]}
            {s !== 'all' && (
              <span className="ml-1.5 opacity-70">{orders.filter((o) => o.status === s).length}</span>
            )}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <div className="card p-12 text-center">
          <p className="font-display text-xl text-earth-800">No orders in this view</p>
          <p className="mt-1 text-sm text-earth-500">New customer orders appear here in real time.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {visible.map((o) => {
            const draft = drafts[o.id];
            return (
              <div key={o.id} className="card p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button onClick={() => toggleExpand(o)} className="text-left">
                    <p className="font-display text-lg text-earth-950">{o.order_number}</p>
                    <p className="text-xs text-earth-500">
                      {o.customer_name} • {o.city}, {o.state} •{' '}
                      {new Date(o.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                    </p>
                  </button>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`badge ${o.payment_status === 'paid' ? 'bg-green-100 text-green-700' : 'bg-gold-100 text-earth-700'}`}>
                      {o.payment_method.toUpperCase()} • {o.payment_status}
                    </span>
                    <span className="font-extrabold text-clay-800">{formatINR(o.total)}</span>
                    <select
                      value={o.status}
                      onChange={(e) => updateStatus(o, e.target.value as OrderStatus)}
                      className="input-field !w-auto !py-1.5 text-xs font-bold"
                      aria-label={`Update status for ${o.order_number}`}
                    >
                      {STATUSES.map((s) => <option key={s} value={s}>{orderStatusLabel[s]}</option>)}
                    </select>
                  </div>
                </div>

                {expanded === o.id && (
                  <div className="mt-4 space-y-5 border-t border-earth-100 pt-4 text-sm">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <p className="text-xs font-extrabold uppercase tracking-wide text-earth-500">Ship To</p>
                        <p className="mt-1 font-semibold">{o.customer_name}</p>
                        <p className="text-earth-700">{o.address_line1}{o.address_line2 ? `, ${o.address_line2}` : ''}</p>
                        <p className="text-earth-700">{o.city}, {o.state} — {o.pincode}</p>
                        <p className="mt-1 text-earth-700">{o.customer_phone} • {o.customer_email}</p>
                      </div>
                      <div>
                        <p className="text-xs font-extrabold uppercase tracking-wide text-earth-500">Items</p>
                        <ul className="mt-1 space-y-1">
                          {(o.order_items ?? []).map((item) => (
                            <li key={item.id} className="flex justify-between gap-3">
                              <span className="text-earth-700">{item.product_name} × {item.quantity}</span>
                              <span className="font-bold">{formatINR(item.unit_price * item.quantity)}</span>
                            </li>
                          ))}
                        </ul>
                        {o.coupon_code && <p className="mt-1 text-xs text-green-600">Coupon {o.coupon_code}: −{formatINR(o.discount)}</p>}
                      </div>
                    </div>

                    {/* Tracking details */}
                    {draft && (
                      <div className="rounded-2xl bg-clay-50 p-4">
                        <p className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-clay-700">
                          <Truck size={14} /> Tracking Details
                        </p>
                        <div className="mt-3 grid gap-3 sm:grid-cols-3">
                          <input
                            className="input-field !py-2 text-xs"
                            placeholder="Courier / Carrier (e.g. Delhivery)"
                            value={draft.tracking_carrier}
                            onChange={(e) => setDraft(o.id, 'tracking_carrier', e.target.value)}
                          />
                          <input
                            className="input-field !py-2 text-xs"
                            placeholder="Tracking Number / AWB"
                            value={draft.tracking_number}
                            onChange={(e) => setDraft(o.id, 'tracking_number', e.target.value)}
                          />
                          <input
                            className="input-field !py-2 text-xs"
                            placeholder="Est. Delivery (e.g. 8 Dec)"
                            value={draft.estimated_delivery}
                            onChange={(e) => setDraft(o.id, 'estimated_delivery', e.target.value)}
                          />
                          <input
                            className="input-field !py-2 text-xs sm:col-span-2"
                            placeholder="Tracking note / update for customer"
                            value={draft.tracking_note}
                            onChange={(e) => setDraft(o.id, 'tracking_note', e.target.value)}
                          />
                          <button
                            type="button"
                            disabled={savingId === o.id}
                            onClick={() => void saveTracking(o)}
                            className="btn-primary !py-2 text-xs"
                          >
                            {savingId === o.id ? 'Saving…' : 'Save Tracking'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
