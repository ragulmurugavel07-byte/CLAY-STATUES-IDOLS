import { useCallback, useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, MapPin, Package, Users } from 'lucide-react';
import { apiRequest } from '@/lib/api';
import { useToast } from '@/contexts/ToastContext';
import { formatINR, orderStatusLabel, type CustomerSummary, type Order } from '@/lib/types';

export default function AdminCustomers() {
  const { showToast } = useToast();
  const [customers, setCustomers] = useState<CustomerSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [customerOrders, setCustomerOrders] = useState<Record<string, Order[]>>({});

  const loadCustomers = useCallback(async () => {
    try {
      const data = await apiRequest<CustomerSummary[]>('/api/admin/customers');
      setCustomers(data);
    } catch {
      showToast('Could not load customers', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadCustomers();
  }, [loadCustomers]);

  const toggleExpand = async (id: string) => {
    if (expandedId === id) {
      setExpandedId(null);
      return;
    }
    setExpandedId(id);
    if (!customerOrders[id]) {
      try {
        const orders = await apiRequest<Order[]>(`/api/admin/customers/${id}/orders`);
        setCustomerOrders((prev) => ({ ...prev, [id]: orders }));
      } catch {
        // ignore
      }
    }
  };

  const toggleActive = async (c: CustomerSummary) => {
    const next = c.is_active === false;
    try {
      await apiRequest(`/api/admin/customers/${c.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ is_active: next }),
      });
      setCustomers((prev) => prev.map((x) => (x.id === c.id ? { ...x, is_active: next } : x)));
      showToast(`Customer ${next ? 'activated' : 'disabled'}`);
    } catch {
      showToast('Could not update customer', 'error');
    }
  };

  const visible = customers.filter((c) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      c.full_name.toLowerCase().includes(q) ||
      (c.email ?? '').toLowerCase().includes(q) ||
      (c.phone ?? '').includes(q)
    );
  });

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 font-display text-2xl">
          <Users size={20} className="text-clay-600" /> Customers ({customers.length})
        </h2>
        <input
          className="input-field w-full sm:!w-64 !py-2 text-sm"
          placeholder="Search name, email or mobile…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-20 animate-pulse rounded-2xl bg-clay-100" />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <div className="card p-12 text-center">
          <p className="font-display text-xl text-earth-800">No customers found</p>
          <p className="mt-1 text-sm text-earth-500">Registered customer accounts appear here.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {visible.map((c) => {
            const open = expandedId === c.id;
            const orders = customerOrders[c.id] ?? [];
            return (
              <div key={c.id} className="card p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => void toggleExpand(c.id)}
                    className="flex items-center gap-3 text-left"
                  >
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-clay-100 font-display text-lg text-clay-700">
                      {c.full_name.charAt(0).toUpperCase()}
                    </span>
                    <div>
                      <p className="font-bold text-earth-950">{c.full_name}</p>
                      <p className="text-xs text-earth-500">
                        {c.email || 'No email'}
                        {c.phone ? ` • +91 ${c.phone}` : ''}
                      </p>
                    </div>
                  </button>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="badge bg-clay-50 text-clay-800">
                      {c.orderCount} order{c.orderCount === 1 ? '' : 's'}
                    </span>
                    <span className="text-sm font-extrabold text-clay-800">
                      {formatINR(c.totalSpent)}
                    </span>
                    <button
                      type="button"
                      onClick={() => void toggleActive(c)}
                      className={`badge cursor-pointer ${
                        c.is_active === false ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-700'
                      }`}
                    >
                      {c.is_active === false ? 'Disabled' : 'Active'}
                    </button>
                    <button
                      type="button"
                      onClick={() => void toggleExpand(c.id)}
                      aria-label="Toggle customer details"
                      className="rounded-lg p-1.5 text-earth-500 hover:bg-clay-50"
                    >
                      {open ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                    </button>
                  </div>
                </div>

                {open && (
                  <div className="mt-4 grid gap-4 border-t border-earth-100 pt-4 text-sm sm:grid-cols-2">
                    <div>
                      <p className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-earth-500">
                        <MapPin size={13} /> Saved Addresses ({c.addresses?.length ?? 0})
                      </p>
                      {!c.addresses || c.addresses.length === 0 ? (
                        <p className="mt-2 text-xs text-earth-500">No saved addresses.</p>
                      ) : (
                        <div className="mt-2 space-y-2">
                          {c.addresses.map((a) => (
                            <div key={a.id} className="rounded-xl bg-clay-50 p-3 text-xs text-earth-700">
                              <p className="font-bold text-earth-900">
                                {a.label} {a.is_default ? '(Default)' : ''}
                              </p>
                              <p>{a.address_line1}{a.address_line2 ? `, ${a.address_line2}` : ''}</p>
                              <p>{a.city}, {a.state} — {a.pincode}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                    <div>
                      <p className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-earth-500">
                        <Package size={13} /> Orders ({orders.length})
                      </p>
                      {orders.length === 0 ? (
                        <p className="mt-2 text-xs text-earth-500">No orders placed by this account yet.</p>
                      ) : (
                        <ul className="mt-2 space-y-2">
                          {orders.map((o) => (
                            <li key={o.id} className="flex items-center justify-between rounded-xl bg-clay-50 px-3 py-2 text-xs">
                              <div>
                                <p className="font-bold text-earth-950">{o.order_number}</p>
                                <p className="text-earth-500">
                                  {new Date(o.created_at).toLocaleDateString('en-IN')} · {orderStatusLabel[o.status] ?? o.status}
                                </p>
                              </div>
                              <span className="font-extrabold text-clay-800">{formatINR(o.total)}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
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
