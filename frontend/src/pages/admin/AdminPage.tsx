import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '@/lib/api';
import type { Coupon, Order, Product, Review } from '@/lib/types';
import AdminLayout, { type AdminTab } from '@/pages/admin/AdminLayout';
import AdminOverview from '@/pages/admin/AdminOverview';
import AdminProducts from '@/pages/admin/AdminProducts';
import AdminOrders from '@/pages/admin/AdminOrders';
import AdminCustomers from '@/pages/admin/AdminCustomers';
import AdminMessages from '@/pages/admin/AdminMessages';
import AdminMore from '@/pages/admin/AdminMore';

interface AdminOverviewResponse {
  orders: Order[];
  products: Product[];
  coupons: Coupon[];
  reviews: Review[];
  customerCount: number;
}

export default function AdminPage() {
  const [tab, setTab] = useState<AdminTab>('overview');
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [customerCount, setCustomerCount] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchAll = useCallback(async () => {
    try {
      const data = await apiRequest<AdminOverviewResponse>('/api/admin/overview');
      setOrders(data.orders);
      setProducts(data.products);
      setCoupons(data.coupons);
      setReviews(data.reviews);
      setCustomerCount(data.customerCount);
    } catch {
      // keep existing state on error
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchAll();
  }, [fetchAll]);

  return (
    <AdminLayout activeTab={tab} onTabChange={setTab}>
      {loading ? (
        <div className="grid gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-clay-100" />
          ))}
        </div>
      ) : (
        <>
          {tab === 'overview' && (
            <AdminOverview
              orders={orders}
              customerCount={customerCount}
              productCount={products.filter((p) => p.is_active).length}
            />
          )}
          {tab === 'products' && <AdminProducts products={products} onChanged={fetchAll} />}
          {tab === 'orders' && <AdminOrders orders={orders} onChanged={fetchAll} />}
          {tab === 'customers' && <AdminCustomers />}
          {tab === 'messages' && <AdminMessages />}
          {tab === 'more' && <AdminMore coupons={coupons} reviews={reviews} onChanged={fetchAll} />}
        </>
      )}
    </AdminLayout>
  );
}
