import { useEffect, useMemo, useState } from 'react';
import { formatINR, type Order } from '@/lib/types';

interface Props {
  orders: Order[];
  customerCount: number | null;
  productCount: number | null;
}

export default function AdminOverview({ orders, customerCount, productCount }: Props) {
  const [revenueByDay, setRevenueByDay] = useState<Array<{ day: string; total: number }>>([]);

  const stats = useMemo(() => {
    const paid = orders.filter((o) => o.payment_status === 'paid' || o.payment_method === 'cod');
    const totalRevenue = paid.reduce((sum, o) => sum + o.total, 0);
    return {
      revenue: totalRevenue,
      orderCount: orders.length,
      customers: customerCount ?? 0,
      products: productCount ?? 0,
      avgOrder: orders.length ? totalRevenue / orders.length : 0,
      pending: orders.filter((o) => ['placed', 'confirmed'].includes(o.status)).length,
    };
  }, [orders, customerCount, productCount]);

  useEffect(() => {
    const days: Array<{ day: string; total: number }> = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const total = orders
        .filter((o) => o.created_at.slice(0, 10) === key)
        .reduce((sum, o) => sum + o.total, 0);
      days.push({ day: key, total });
    }
    setRevenueByDay(days);
  }, [orders]);

  const maxRevenue = Math.max(...revenueByDay.map((d) => d.total), 1);

  const topProducts = useMemo(() => {
    const counts = new Map<string, { name: string; qty: number; revenue: number }>();
    orders.forEach((o) =>
      (o.order_items ?? []).forEach((item) => {
        const prev = counts.get(item.product_name) ?? { name: item.product_name, qty: 0, revenue: 0 };
        counts.set(item.product_name, {
          name: item.product_name,
          qty: prev.qty + item.quantity,
          revenue: prev.revenue + item.unit_price * item.quantity,
        });
      })
    );
    return [...counts.values()].sort((a, b) => b.qty - a.qty).slice(0, 5);
  }, [orders]);

  return (
    <div className="space-y-8">
      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: 'Total Revenue', value: formatINR(stats.revenue), tone: 'bg-clay-700 text-white' },
          { label: 'Total Orders', value: String(stats.orderCount), tone: 'bg-white' },
          { label: 'Customers', value: String(stats.customers), tone: 'bg-white' },
          { label: 'Products Live', value: String(stats.products), tone: 'bg-white' },
        ].map(({ label, value, tone }) => (
          <div key={label} className={`card p-5 ${tone}`}>
            <p className={`text-xs font-bold uppercase tracking-widest ${tone === 'bg-white' ? 'text-earth-500' : 'text-cream/70'}`}>{label}</p>
            <p className={`mt-2 font-display text-2xl sm:text-3xl ${tone === 'bg-white' ? 'text-earth-950' : ''}`}>{value}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Revenue chart */}
        <div className="card p-6 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg">Revenue — Last 14 Days</h3>
            <span className="text-xs font-bold text-earth-500">Avg order {formatINR(stats.avgOrder)}</span>
          </div>
          <div className="mt-6 flex h-44 items-end gap-1.5">
            {revenueByDay.map((d) => (
              <div key={d.day} className="group relative flex-1">
                <div
                  className="w-full rounded-t-md bg-clay-500 transition-colors group-hover:bg-clay-700"
                  style={{ height: `${Math.max((d.total / maxRevenue) * 160, 4)}px` }}
                />
                <span className="pointer-events-none absolute -top-7 left-1/2 hidden -translate-x-1/2 whitespace-nowrap rounded bg-earth-950 px-2 py-1 text-[10px] font-bold text-white group-hover:block">
                  {formatINR(d.total)}
                </span>
              </div>
            ))}
          </div>
          <div className="mt-2 flex justify-between text-[10px] font-bold text-earth-400">
            <span>14 days ago</span>
            <span>Today</span>
          </div>
        </div>

        {/* Top products */}
        <div className="card p-6">
          <h3 className="font-display text-lg">Top Sellers</h3>
          {topProducts.length === 0 ? (
            <p className="mt-4 text-sm text-earth-500">No sales yet — orders will appear here.</p>
          ) : (
            <ol className="mt-4 space-y-3">
              {topProducts.map((p, i) => (
                <li key={p.name} className="flex items-center gap-3 text-sm">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-clay-100 text-xs font-extrabold text-clay-700">
                    {i + 1}
                  </span>
                  <span className="min-w-0 flex-1 truncate font-semibold">{p.name}</span>
                  <span className="shrink-0 text-xs font-bold text-earth-500">{p.qty} sold</span>
                </li>
              ))}
            </ol>
          )}
          <div className="mt-6 rounded-xl bg-gold-100 p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-earth-600">Pending Fulfilment</p>
            <p className="mt-1 font-display text-2xl text-earth-950">{stats.pending} orders</p>
          </div>
        </div>
      </div>
    </div>
  );
}
