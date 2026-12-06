import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart3, Boxes, ExternalLink, LayoutDashboard, LogOut, Mail, Menu, Tags, Users, X } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import type { ReactNode } from 'react';

export type AdminTab = 'overview' | 'products' | 'orders' | 'customers' | 'messages' | 'more';

interface AdminLayoutProps {
  activeTab: AdminTab;
  onTabChange: (tab: AdminTab) => void;
  children: ReactNode;
}

const navItems: Array<{ id: AdminTab; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'products', label: 'Products', icon: Boxes },
  { id: 'orders', label: 'Orders', icon: BarChart3 },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'messages', label: 'Messages', icon: Mail },
  { id: 'more', label: 'Coupons & Reviews', icon: Tags },
];

export default function AdminLayout({ activeTab, onTabChange, children }: AdminLayoutProps) {
  const { user, signOut } = useAuth();
  const { showToast } = useToast();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleSignOut = async () => {
    await signOut();
    showToast('Signed out of admin console', 'info');
  };

  const nav = (
    <nav className="flex flex-1 flex-col gap-1 p-4">
      {navItems.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          onClick={() => {
            onTabChange(id);
            setMobileOpen(false);
          }}
          className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-bold transition-colors ${
            activeTab === id ? 'bg-gold-500 text-earth-950' : 'text-earth-200 hover:bg-earth-800 hover:text-cream'
          }`}
        >
          <Icon size={17} />
          {label}
        </button>
      ))}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-earth-950">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-earth-800 bg-earth-900 lg:flex">
        <Link to="/" className="flex items-center gap-2.5 border-b border-earth-800 px-5 py-5">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-clay-600 font-display text-xl text-cream">
            ॐ
          </span>
          <div className="leading-tight">
            <p className="font-display text-base text-cream">Clay Statues</p>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-gold-400">Admin Console</p>
          </div>
        </Link>
        {nav}
        <div className="border-t border-earth-800 p-4">
          <Link
            to="/home"
            className="mb-2 flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold text-earth-300 transition-colors hover:bg-earth-800 hover:text-cream"
          >
            <ExternalLink size={13} /> View Customer Store
          </Link>
          <p className="truncate px-4 pb-2 text-xs text-earth-400">{user?.email}</p>
          <button
            onClick={handleSignOut}
            className="flex w-full items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold text-red-400 transition-colors hover:bg-red-500/10"
          >
            <LogOut size={13} /> Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-[70] lg:hidden">
          <div className="absolute inset-0 bg-earth-950/70" onClick={() => setMobileOpen(false)} />
          <div className="absolute bottom-0 left-0 right-0 top-0 flex w-72 flex-col bg-earth-900">
            <div className="flex items-center justify-between border-b border-earth-800 px-5 py-5">
              <p className="font-display text-lg text-cream">Admin Console</p>
              <button onClick={() => setMobileOpen(false)} aria-label="Close menu" className="text-earth-300">
                <X size={20} />
              </button>
            </div>
            {nav}
            <div className="border-t border-earth-800 p-4">
              <Link to="/home" className="mb-2 flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold text-earth-300">
                <ExternalLink size={13} /> View Customer Store
              </Link>
              <button onClick={handleSignOut} className="flex w-full items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold text-red-400">
                <LogOut size={13} /> Sign Out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 flex items-center gap-3 border-b border-earth-800 bg-earth-900/90 px-4 py-3.5 backdrop-blur lg:px-8">
          <button
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
            className="rounded-lg p-2 text-earth-200 hover:bg-earth-800 lg:hidden"
          >
            <Menu size={20} />
          </button>
          <p className="font-display text-lg text-cream">Store Management</p>
          <span className="ml-auto hidden items-center gap-2 rounded-full bg-earth-800 px-3.5 py-1.5 text-xs font-bold text-gold-300 sm:flex">
            <span className="h-2 w-2 rounded-full bg-green-400" /> Live Store
          </span>
        </header>
        <main className="flex-1 px-4 py-6 lg:px-8 lg:py-8">
          <div className="rounded-3xl bg-cream p-4 shadow-2xl sm:p-6 lg:p-8">{children}</div>
        </main>
      </div>
    </div>
  );
}
