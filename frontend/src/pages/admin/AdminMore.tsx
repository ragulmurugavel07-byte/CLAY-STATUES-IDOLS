import { useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { ApiError, apiRequest } from '@/lib/api';
import { useToast } from '@/contexts/ToastContext';
import type { Coupon, Review } from '@/lib/types';
import { StarRating } from '@/components/StarRating';

interface Props {
  coupons: Coupon[];
  reviews: Review[];
  onChanged: () => void;
}

export default function AdminMore({ coupons, reviews, onChanged }: Props) {
  const { showToast } = useToast();
  const [couponForm, setCouponForm] = useState({
    code: '', description: '', discount_type: 'percent' as 'percent' | 'flat',
    discount_value: '', min_order_value: '0', max_discount: '',
  });
  const [busy, setBusy] = useState(false);

  const addCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = couponForm.code.trim().toUpperCase();
    if (!code || !couponForm.discount_value) {
      showToast('Code and discount value are required', 'error');
      return;
    }
    setBusy(true);
    try {
      await apiRequest('/api/admin/coupons', {
        method: 'POST',
        body: JSON.stringify({
          code,
          description: couponForm.description.trim(),
          discount_type: couponForm.discount_type,
          discount_value: Number(couponForm.discount_value),
          min_order_value: Number(couponForm.min_order_value) || 0,
          max_discount: couponForm.max_discount ? Number(couponForm.max_discount) : null,
          is_active: true,
        }),
      });
      showToast(`Coupon ${code} created`);
      setCouponForm({ code: '', description: '', discount_type: 'percent', discount_value: '', min_order_value: '0', max_discount: '' });
      onChanged();
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Could not create coupon', 'error');
    } finally {
      setBusy(false);
    }
  };

  const toggleCoupon = async (c: Coupon) => {
    try {
      await apiRequest(`/api/admin/coupons/${c.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ is_active: !c.is_active }),
      });
      onChanged();
    } catch {
      showToast('Could not update coupon', 'error');
    }
  };

  const deleteCoupon = async (c: Coupon) => {
    if (!window.confirm(`Delete coupon ${c.code}?`)) return;
    try {
      await apiRequest(`/api/admin/coupons/${c.id}`, { method: 'DELETE' });
      showToast('Coupon deleted');
      onChanged();
    } catch {
      showToast('Could not delete coupon', 'error');
    }
  };

  const setReviewApproval = async (r: Review, approved: boolean) => {
    try {
      await apiRequest(`/api/admin/reviews/${r.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ is_approved: approved }),
      });
      onChanged();
    } catch {
      showToast('Could not update review', 'error');
    }
  };

  const deleteReview = async (r: Review) => {
    if (!window.confirm('Delete this review permanently?')) return;
    try {
      await apiRequest(`/api/admin/reviews/${r.id}`, { method: 'DELETE' });
      showToast('Review deleted');
      onChanged();
    } catch {
      showToast('Could not delete review', 'error');
    }
  };

  return (
    <div className="grid gap-8 xl:grid-cols-2">
      {/* Coupons */}
      <section>
        <h2 className="font-display text-2xl">Discount Coupons</h2>
        <form onSubmit={addCoupon} className="card mt-4 grid gap-3 p-5 sm:grid-cols-2">
          <input className="input-field" placeholder="CODE (e.g. HOLI10)" value={couponForm.code}
            onChange={(e) => setCouponForm({ ...couponForm, code: e.target.value.toUpperCase() })} />
          <select className="input-field" value={couponForm.discount_type}
            onChange={(e) => setCouponForm({ ...couponForm, discount_type: e.target.value as 'percent' | 'flat' })}>
            <option value="percent">% discount</option>
            <option value="flat">Flat ₹ off</option>
          </select>
          <input className="input-field" type="number" min="1" placeholder="Discount value" value={couponForm.discount_value}
            onChange={(e) => setCouponForm({ ...couponForm, discount_value: e.target.value })} />
          <input className="input-field" type="number" min="0" placeholder="Min order ₹" value={couponForm.min_order_value}
            onChange={(e) => setCouponForm({ ...couponForm, min_order_value: e.target.value })} />
          <input className="input-field" type="number" min="0" placeholder="Max discount ₹ (optional)" value={couponForm.max_discount}
            onChange={(e) => setCouponForm({ ...couponForm, max_discount: e.target.value })} />
          <input className="input-field" placeholder="Description" value={couponForm.description}
            onChange={(e) => setCouponForm({ ...couponForm, description: e.target.value })} />
          <button type="submit" disabled={busy} className="btn-primary !py-2.5 text-xs sm:col-span-2">
            <Plus size={14} /> Create Coupon
          </button>
        </form>
        <div className="mt-4 space-y-3">
          {coupons.map((c) => (
            <div key={c.id} className="card flex flex-wrap items-center justify-between gap-3 p-4">
              <div>
                <p className="font-display text-lg">{c.code}</p>
                <p className="text-xs text-earth-500">
                  {c.discount_type === 'percent' ? `${c.discount_value}% off` : `₹${c.discount_value} off`}
                  {c.min_order_value > 0 && ` • min ₹${c.min_order_value}`}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => toggleCoupon(c)}
                  className={`badge cursor-pointer ${c.is_active ? 'bg-green-100 text-green-700' : 'bg-earth-100 text-earth-500'}`}>
                  {c.is_active ? 'Active' : 'Paused'}
                </button>
                <button onClick={() => deleteCoupon(c)} aria-label={`Delete ${c.code}`}
                  className="rounded-lg p-1.5 text-red-400 hover:bg-red-50 hover:text-red-600">
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Reviews */}
      <div className="space-y-8">
        <section>
          <h2 className="font-display text-2xl">Customer Reviews ({reviews.length})</h2>
          <div className="mt-4 space-y-3">
            {reviews.length === 0 && (
              <p className="card p-6 text-sm text-earth-500">No reviews yet — they appear here as customers write them.</p>
            )}
            {reviews.slice(0, 10).map((r) => (
              <div key={r.id} className="card flex flex-wrap items-start justify-between gap-3 p-4">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <StarRating rating={r.rating} size={13} />
                    <span className="text-xs font-bold text-clay-700">{r.user_name}</span>
                    {!r.is_approved && <span className="badge bg-earth-100 text-earth-500">Hidden</span>}
                  </div>
                  <p className="mt-1 line-clamp-2 text-sm text-earth-700">{r.comment}</p>
                </div>
                <div className="flex shrink-0 gap-1.5">
                  <button onClick={() => setReviewApproval(r, !r.is_approved)}
                    className="rounded-lg px-3 py-1.5 text-xs font-bold text-clay-700 hover:bg-clay-100">
                    {r.is_approved ? 'Hide' : 'Approve'}
                  </button>
                  <button onClick={() => deleteReview(r)} aria-label="Delete review"
                    className="rounded-lg p-1.5 text-red-400 hover:bg-red-50 hover:text-red-600">
                    <X size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
