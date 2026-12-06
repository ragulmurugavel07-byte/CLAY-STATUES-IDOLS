import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  Heart,
  LogOut,
  MapPin,
  Package,
  Plus,
  Search,
  ShoppingBag,
  Trash2,
  Truck,
  User as UserIcon,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useWishlist } from '@/contexts/WishlistContext';
import { useCart } from '@/contexts/CartContext';
import { useToast } from '@/contexts/ToastContext';
import { ApiError, apiRequest } from '@/lib/api';
import type { CustomerAddress, CustomerProfile, Order } from '@/lib/types';
import OrderTrackingCard from '@/components/OrderTrackingCard';

type DashboardTab = 'profile' | 'orders' | 'track' | 'addresses';

const EMPTY_ADDRESS = {
  label: 'Home',
  full_name: '',
  phone: '',
  address_line1: '',
  address_line2: '',
  city: '',
  state: 'Tamil Nadu',
  pincode: '',
  is_default: false,
};

export default function AccountPage() {
  const { user, refreshUser, signOut } = useAuth();
  const wishlist = useWishlist();
  const cart = useCart();
  const { showToast } = useToast();

  const [tab, setTab] = useState<DashboardTab>('profile');
  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(true);

  const [profileForm, setProfileForm] = useState({ full_name: '', email: '', phone: '' });
  const [savingProfile, setSavingProfile] = useState(false);

  const [addingAddress, setAddingAddress] = useState(false);
  const [editingAddrId, setEditingAddrId] = useState<string | null>(null);
  const [addrForm, setAddrForm] = useState({ ...EMPTY_ADDRESS });
  const [savingAddr, setSavingAddr] = useState(false);

  const [trackNumber, setTrackNumber] = useState('');
  const [trackedOrder, setTrackedOrder] = useState<Order | null>(null);
  const [trackingBusy, setTrackingBusy] = useState(false);

  const loadAccountData = useCallback(async () => {
    if (!user) return;
    setLoadingOrders(true);
    try {
      const [prof, myOrders] = await Promise.all([
        apiRequest<CustomerProfile>('/api/customer/profile'),
        apiRequest<Order[]>('/api/orders/mine'),
      ]);
      setProfile(prof);
      setProfileForm({
        full_name: prof.full_name || '',
        email: prof.email || '',
        phone: prof.phone || '',
      });
      setOrders(myOrders);
    } catch {
      // ignore initial load error
    } finally {
      setLoadingOrders(false);
    }
  }, [user]);

  useEffect(() => {
    void loadAccountData();
  }, [loadAccountData]);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (profileForm.full_name.trim().length < 2) {
      showToast('Please enter your full name', 'error');
      return;
    }
    setSavingProfile(true);
    try {
      const updated = await apiRequest<CustomerProfile>('/api/customer/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          full_name: profileForm.full_name.trim(),
          email: profileForm.email.trim() || undefined,
          phone: profileForm.phone.trim() || undefined,
        }),
      });
      setProfile(updated);
      await refreshUser();
      showToast('Profile updated');
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Could not update profile', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const openNewAddress = () => {
    setEditingAddrId(null);
    setAddrForm({
      ...EMPTY_ADDRESS,
      full_name: profile?.full_name || user?.full_name || '',
      phone: profile?.phone || user?.phone || '',
    });
    setAddingAddress(true);
  };

  const openEditAddress = (addr: CustomerAddress) => {
    setAddingAddress(false);
    setEditingAddrId(addr.id);
    setAddrForm({
      label: addr.label,
      full_name: addr.full_name,
      phone: addr.phone,
      address_line1: addr.address_line1,
      address_line2: addr.address_line2,
      city: addr.city,
      state: addr.state,
      pincode: addr.pincode,
      is_default: addr.is_default,
    });
  };

  const saveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(addrForm.pincode)) {
      showToast('Please enter a valid 6-digit pincode', 'error');
      return;
    }
    setSavingAddr(true);
    try {
      const addresses = editingAddrId
        ? await apiRequest<CustomerAddress[]>(`/api/customer/addresses/${editingAddrId}`, {
            method: 'PATCH',
            body: JSON.stringify(addrForm),
          })
        : await apiRequest<CustomerAddress[]>('/api/customer/addresses', {
            method: 'POST',
            body: JSON.stringify(addrForm),
          });
      setProfile((prev) => (prev ? { ...prev, addresses } : prev));
      setAddingAddress(false);
      setEditingAddrId(null);
      showToast(editingAddrId ? 'Address updated' : 'Address saved');
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Could not save address', 'error');
    } finally {
      setSavingAddr(false);
    }
  };

  const setDefaultAddress = async (addrId: string) => {
    try {
      const addresses = await apiRequest<CustomerAddress[]>(`/api/customer/addresses/${addrId}`, {
        method: 'PATCH',
        body: JSON.stringify({ is_default: true }),
      });
      setProfile((prev) => (prev ? { ...prev, addresses } : prev));
      showToast('Default delivery address updated');
    } catch {
      showToast('Could not update default address', 'error');
    }
  };

  const deleteAddress = async (addrId: string) => {
    try {
      const addresses = await apiRequest<CustomerAddress[]>(`/api/customer/addresses/${addrId}`, {
        method: 'DELETE',
      });
      setProfile((prev) => (prev ? { ...prev, addresses } : prev));
      showToast('Address removed', 'info');
    } catch {
      showToast('Could not remove address', 'error');
    }
  };

  const handleTrackOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = trackNumber.trim().toUpperCase();
    if (!num) return;
    setTrackingBusy(true);
    try {
      const data = await apiRequest<Order>(`/api/orders/track/${encodeURIComponent(num)}`);
      setTrackedOrder(data);
    } catch (err) {
      setTrackedOrder(null);
      showToast(err instanceof ApiError ? err.message : 'No order found with that number', 'error');
    } finally {
      setTrackingBusy(false);
    }
  };

  if (!user) return null;

  const fullName = profile?.full_name || user.full_name || user.email?.split('@')[0] || 'Customer';
  const addresses = profile?.addresses ?? [];

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      {/* Header */}
      <div className="card flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-4">
          <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-clay-100 font-display text-2xl text-clay-700">
            {fullName.charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0">
            <h1 className="truncate font-display text-2xl text-earth-950">{fullName}</h1>
            <p className="truncate text-sm text-earth-600">
              {profile?.email || user.email || (profile?.phone ? `+91 ${profile.phone}` : '')}
            </p>
            {(profile?.phone || user.phone) && (profile?.email || user.email) && (
              <p className="text-xs text-earth-500">+91 {profile?.phone || user.phone}</p>
            )}
          </div>
        </div>
        <button onClick={signOut} className="btn-secondary !py-2 text-xs">
          <LogOut size={14} /> Logout
        </button>
      </div>

      {/* Quick stats */}
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        {[
          { icon: Package, label: 'Total Orders', value: loadingOrders ? '…' : String(orders.length), link: '/orders' },
          { icon: Heart, label: 'Wishlist Items', value: String(wishlist.items.length), link: '/wishlist' },
          { icon: ShoppingBag, label: 'Cart Items', value: String(cart.itemCount), link: '/cart' },
        ].map(({ icon: Icon, label, value, link }) => (
          <Link key={label} to={link} className="card group flex items-center gap-4 p-5 transition-all hover:-translate-y-0.5 hover:shadow-card-hover">
            <span className="rounded-full bg-clay-100 p-3 text-clay-700"><Icon size={20} /></span>
            <div>
              <p className="font-display text-2xl text-earth-950">{value}</p>
              <p className="text-xs font-bold uppercase tracking-wide text-earth-500">{label}</p>
            </div>
          </Link>
        ))}
      </div>

      {/* Dashboard navigation tabs */}
      <div className="mt-6 flex flex-wrap gap-2">
        {(
          [
            { id: 'profile', label: 'My Profile', icon: UserIcon },
            { id: 'orders', label: `My Orders (${orders.length})`, icon: Package },
            { id: 'track', label: 'Track Order', icon: Truck },
            { id: 'addresses', label: `My Addresses (${addresses.length})`, icon: MapPin },
          ] as const
        ).map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition-colors sm:text-sm ${
              tab === id ? 'bg-clay-700 text-white shadow-card' : 'bg-white text-earth-700 hover:bg-clay-50 border border-earth-100'
            }`}
          >
            <Icon size={15} /> {label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {tab === 'profile' && (
        <div className="card mt-6 p-6">
          <h2 className="flex items-center gap-2 font-display text-xl">
            <UserIcon size={18} className="text-clay-600" /> My Profile
          </h2>
          <p className="mt-1 text-xs text-earth-500">Manage your personal account information.</p>
          <form onSubmit={saveProfile} className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="input-label">Full Name</label>
              <input
                className="input-field"
                value={profileForm.full_name}
                onChange={(e) => setProfileForm({ ...profileForm, full_name: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="input-label">Email</label>
              <input
                type="email"
                className="input-field"
                value={profileForm.email}
                onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                placeholder="you@example.com"
              />
            </div>
            <div>
              <label className="input-label">Mobile Number</label>
              <input
                className="input-field"
                value={profileForm.phone}
                inputMode="numeric"
                onChange={(e) =>
                  setProfileForm({ ...profileForm, phone: e.target.value.replace(/[^\d]/g, '').slice(0, 10) })
                }
                placeholder="10-digit mobile number"
              />
            </div>
            <div className="sm:col-span-2">
              <button type="submit" disabled={savingProfile} className="btn-primary !py-2.5 text-xs">
                {savingProfile ? 'Saving…' : 'Save Profile'}
              </button>
            </div>
          </form>
        </div>
      )}

      {tab === 'orders' && (
        <div className="mt-6 space-y-4">
          {loadingOrders ? (
            <div className="h-40 animate-pulse rounded-2xl bg-clay-100" />
          ) : orders.length === 0 ? (
            <div className="card p-10 text-center">
              <p className="font-display text-xl text-earth-900">No orders yet</p>
              <p className="mt-1 text-sm text-earth-600">Your personal order history will appear here.</p>
              <Link to="/shop" className="btn-primary mt-5 !py-2.5 text-xs">Browse Shop</Link>
            </div>
          ) : (
            orders.map((o) => <OrderTrackingCard key={o.id} order={o} />)
          )}
        </div>
      )}

      {tab === 'track' && (
        <div className="mt-6 space-y-5">
          <form onSubmit={handleTrackOrder} className="card flex flex-col gap-3 p-5 sm:flex-row sm:items-center">
            <label className="flex items-center gap-2 text-sm font-bold text-earth-800 sm:shrink-0">
              <Search size={15} className="text-clay-600" /> Order ID:
            </label>
            <input
              className="input-field flex-1"
              value={trackNumber}
              onChange={(e) => setTrackNumber(e.target.value)}
              placeholder="Enter your order number, e.g. CSI-XXXXX"
            />
            <button type="submit" disabled={trackingBusy} className="btn-primary !py-2.5 text-xs sm:!px-6">
              {trackingBusy ? 'Checking…' : 'Track Order'}
            </button>
          </form>
          {trackedOrder && <OrderTrackingCard order={trackedOrder} highlight />}
          {orders.length > 0 && !trackedOrder && (
            <div className="card p-5">
              <p className="text-xs font-extrabold uppercase tracking-wide text-earth-500">Your Recent Orders</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {orders.slice(0, 5).map((o) => (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => {
                      setTrackNumber(o.order_number);
                      setTrackedOrder(o);
                    }}
                    className="badge cursor-pointer bg-clay-50 text-clay-800 hover:bg-clay-100"
                  >
                    {o.order_number}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'addresses' && (
        <div className="card mt-6 p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-display text-xl">
              <MapPin size={18} className="text-clay-600" /> My Addresses
            </h2>
            {!addingAddress && !editingAddrId && (
              <button onClick={openNewAddress} className="btn-primary !px-4 !py-2 text-xs">
                <Plus size={14} /> Add Address
              </button>
            )}
          </div>

          {(addingAddress || editingAddrId) && (
            <form onSubmit={saveAddress} className="mt-5 grid gap-4 rounded-2xl border border-earth-100 bg-clay-50/50 p-4 sm:grid-cols-2">
              <div>
                <label className="input-label">Label</label>
                <input
                  className="input-field"
                  value={addrForm.label}
                  onChange={(e) => setAddrForm({ ...addrForm, label: e.target.value })}
                  placeholder="Home / Office"
                />
              </div>
              <div>
                <label className="input-label">Recipient Name *</label>
                <input
                  className="input-field"
                  value={addrForm.full_name}
                  onChange={(e) => setAddrForm({ ...addrForm, full_name: e.target.value })}
                  required
                />
              </div>
              <div>
                <label className="input-label">Phone (10 digits) *</label>
                <input
                  className="input-field"
                  value={addrForm.phone}
                  inputMode="numeric"
                  onChange={(e) =>
                    setAddrForm({ ...addrForm, phone: e.target.value.replace(/[^\d]/g, '').slice(0, 10) })
                  }
                  required
                />
              </div>
              <div>
                <label className="input-label">Pincode *</label>
                <input
                  className="input-field"
                  value={addrForm.pincode}
                  inputMode="numeric"
                  onChange={(e) =>
                    setAddrForm({ ...addrForm, pincode: e.target.value.replace(/[^\d]/g, '').slice(0, 6) })
                  }
                  required
                />
              </div>
              <div className="sm:col-span-2">
                <label className="input-label">Address Line 1 *</label>
                <input
                  className="input-field"
                  value={addrForm.address_line1}
                  onChange={(e) => setAddrForm({ ...addrForm, address_line1: e.target.value })}
                  required
                />
              </div>
              <div className="sm:col-span-2">
                <label className="input-label">Address Line 2</label>
                <input
                  className="input-field"
                  value={addrForm.address_line2}
                  onChange={(e) => setAddrForm({ ...addrForm, address_line2: e.target.value })}
                />
              </div>
              <div>
                <label className="input-label">City *</label>
                <input
                  className="input-field"
                  value={addrForm.city}
                  onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })}
                  required
                />
              </div>
              <div>
                <label className="input-label">State *</label>
                <input
                  className="input-field"
                  value={addrForm.state}
                  onChange={(e) => setAddrForm({ ...addrForm, state: e.target.value })}
                  required
                />
              </div>
              <label className="flex items-center gap-2 text-sm font-semibold text-earth-800 sm:col-span-2">
                <input
                  type="checkbox"
                  checked={addrForm.is_default}
                  onChange={(e) => setAddrForm({ ...addrForm, is_default: e.target.checked })}
                  className="h-4 w-4 rounded border-earth-300 text-clay-700 focus:ring-clay-500"
                />
                Set as default delivery address
              </label>
              <div className="flex gap-3 sm:col-span-2">
                <button type="submit" disabled={savingAddr} className="btn-primary !py-2.5 text-xs">
                  {savingAddr ? 'Saving…' : 'Save Address'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAddingAddress(false);
                    setEditingAddrId(null);
                  }}
                  className="btn-secondary !py-2.5 text-xs"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          {addresses.length === 0 ? (
            <p className="mt-4 text-sm text-earth-600">
              No saved addresses yet — add one for faster checkout.
            </p>
          ) : (
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              {addresses.map((addr) => (
                <div
                  key={addr.id}
                  className={`rounded-2xl border p-4 text-sm ${
                    addr.is_default ? 'border-clay-500 bg-clay-50/70' : 'border-earth-100 bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-base text-earth-950">{addr.label}</span>
                    {addr.is_default && (
                      <span className="badge bg-clay-700 text-white">Default</span>
                    )}
                  </div>
                  <p className="mt-1 font-bold text-earth-900">{addr.full_name}</p>
                  <p className="text-earth-700">
                    {addr.address_line1}
                    {addr.address_line2 ? `, ${addr.address_line2}` : ''}
                  </p>
                  <p className="text-earth-700">
                    {addr.city}, {addr.state} — {addr.pincode}
                  </p>
                  {addr.phone && <p className="mt-1 text-xs text-earth-600">Phone: {addr.phone}</p>}
                  <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-earth-100 pt-2.5 text-xs font-bold">
                    {!addr.is_default && (
                      <button
                        type="button"
                        onClick={() => void setDefaultAddress(addr.id)}
                        className="inline-flex items-center gap-1 text-clay-700 hover:underline"
                      >
                        <Check size={12} /> Set Default
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openEditAddress(addr)}
                      className="text-earth-700 hover:text-clay-700"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteAddress(addr.id)}
                      className="ml-auto inline-flex items-center gap-1 text-red-500 hover:text-red-600"
                    >
                      <Trash2 size={12} /> Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="mt-6 flex flex-wrap gap-3">
        <Link to="/orders" className="btn-secondary !py-2.5 text-xs"><Package size={14} /> My Orders Page</Link>
        <Link to="/shop" className="btn-primary !py-2.5 text-xs"><ShoppingBag size={14} /> Continue Shopping</Link>
      </div>
    </div>
  );
}
