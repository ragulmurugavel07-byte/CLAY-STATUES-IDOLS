import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, Search } from 'lucide-react';
import { ApiError, apiRequest } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import type { Order } from '@/lib/types';
import OrderTrackingCard from '@/components/OrderTrackingCard';

export default function OrdersPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [trackNumber, setTrackNumber] = useState('');
  const [trackedOrder, setTrackedOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (!user) {
      setOrders([]);
      setTrackedOrder(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    apiRequest<Order[]>('/api/orders/mine')
      .then((data) => {
        setOrders(data);
      })
      .catch(() => {
        showToast('Could not load your orders', 'error');
      })
      .finally(() => {
        setLoading(false);
      });
  }, [user, showToast]);

  const trackByNumber = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      showToast('Please sign in to track your order', 'info');
      return;
    }
    const num = trackNumber.trim().toUpperCase();
    if (!num) return;
    try {
      const data = await apiRequest<Order>(`/api/orders/track/${encodeURIComponent(num)}`);
      setTrackedOrder(data);
    } catch (err) {
      showToast(
        err instanceof ApiError ? err.message : 'No order found in your account with that number',
        'error'
      );
      setTrackedOrder(null);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <h1 className="section-title">My Orders</h1>
      <p className="mt-1 text-sm text-earth-600">Track deliveries and revisit your personal orders.</p>

      {/* Logged-in tracking */}
      {user && (
        <form onSubmit={trackByNumber} className="card mt-6 flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
          <label className="flex items-center gap-2 text-sm font-bold text-earth-800 sm:shrink-0">
            <Search size={15} className="text-clay-600" /> Track your order:
          </label>
          <input
            className="input-field flex-1"
            value={trackNumber}
            onChange={(e) => setTrackNumber(e.target.value)}
            placeholder="Enter order number, e.g. CSI-XXXXX"
          />
          <button type="submit" className="btn-primary !py-2.5 text-xs sm:!px-6">Track</button>
        </form>
      )}

      {trackedOrder && (
        <div className="mt-5">
          <OrderTrackingCard order={trackedOrder} highlight />
        </div>
      )}

      {/* Order list */}
      {loading ? (
        <div className="mt-8 space-y-4">
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="h-40 animate-pulse rounded-2xl bg-clay-100" />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="card mt-8 p-12 text-center">
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-clay-100 text-clay-700">
            <Package size={26} />
          </span>
          <p className="mt-4 font-display text-2xl text-earth-900">
            {user ? 'No orders yet' : 'Sign in to view and track your orders'}
          </p>
          <p className="mt-2 text-sm text-earth-600">
            {user
              ? 'Your handcrafted pieces await — start shopping!'
              : 'Order history and tracking are private to your customer account.'}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link to="/shop" className="btn-primary !py-2.5 text-xs">Browse Shop</Link>
            {!user && (
              <Link to="/login" state={{ from: '/orders' }} className="btn-secondary !py-2.5 text-xs">
                Sign In
              </Link>
            )}
          </div>
        </div>
      ) : (
        <div className="mt-8 space-y-5">
          {orders.map((o) => <OrderTrackingCard key={o.id} order={o} />)}
        </div>
      )}
    </div>
  );
}
