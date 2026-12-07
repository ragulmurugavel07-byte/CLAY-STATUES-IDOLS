import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronDown,
  Heart,
  LogOut,
  Menu,
  MapPin,
  Search,
  ShoppingBag,
  LayoutDashboard,
  X,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useCart } from '@/contexts/CartContext';
import { useWishlist } from '@/contexts/WishlistContext';

interface NavbarProps {
  searchQuery: string;
  onSearch: (q: string) => void;
}

const navLinks = [
  { to: '/shop', label: 'All Products' },
  { to: '/festival', label: 'Festival Deals' },
  { to: '/custom-order', label: 'Custom Orders' },
];

export default function Navbar({ searchQuery, onSearch }: NavbarProps) {
  const { user, isAdmin, signOut } = useAuth();
  const { itemCount } = useCart();
  const wishlist = useWishlist();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const closeMobile = () => setMobileOpen(false);

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    navigate(`/shop?q=${encodeURIComponent(searchQuery)}`);
    closeMobile();
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/home');
  };

  return (
    <header
      className={`sticky top-0 z-50 bg-[#131921] text-white transition-all duration-300 ${scrolled ? 'shadow-lg' : ''}`}
    >
      <div className="mx-auto flex max-w-[1500px] items-center gap-2 px-3 py-2 sm:gap-3 sm:px-4 lg:px-6">
        {/* Logo */}
        <Link to="/home" className="flex shrink-0 items-center gap-2 border border-transparent px-1 py-1 hover:border-white" onClick={closeMobile}>
          <span className="flex h-9 w-9 items-center justify-center rounded-full border border-[#febd69] bg-[#232f3e] font-display text-xl text-[#febd69]">ॐ</span>
          <span className="hidden leading-tight sm:block">
            <span className="block font-display text-base leading-none text-white sm:text-lg">Clay Statues</span>
            <span className="block text-[9px] font-bold uppercase tracking-[0.18em] text-[#febd69]">&amp; Idols</span>
          </span>
        </Link>

        <button className="hidden shrink-0 items-end gap-1 border border-transparent px-2 py-1 text-left hover:border-white md:flex">
          <MapPin size={18} className="mb-0.5 text-white" />
          <span className="leading-tight">
            <span className="block text-[11px] text-gray-300">Deliver to</span>
            <span className="block text-xs font-bold">India</span>
          </span>
        </button>

        {/* Amazon-style search */}
        <form onSubmit={submitSearch} className="flex min-w-0 flex-1">
          <button type="button" className="hidden h-10 items-center rounded-l-md border-r border-gray-300 bg-gray-100 px-3 text-xs font-bold text-gray-700 sm:flex">
            All <ChevronDown size={12} className="ml-1" />
          </button>
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearch(e.target.value)}
            placeholder="Search Clay Statues & Idols"
            className="h-10 min-w-0 flex-1 rounded-l-md bg-white px-3 text-sm text-gray-900 placeholder:text-gray-500 outline-none ring-0 [color-scheme:light] sm:rounded-none"
          />
          <button type="submit" aria-label="Search" className="flex h-10 w-11 items-center justify-center rounded-r-md bg-[#febd69] text-[#232f3e] transition-colors hover:bg-[#f3a847]">
            <Search size={20} />
          </button>
        </form>

        {/* Actions */}
        <div className="flex shrink-0 items-center gap-1">
          <Link to="/wishlist" aria-label="Wishlist" className="relative hidden border border-transparent p-2 hover:border-white sm:block">
            <Heart size={20} />
            {wishlist.items.length > 0 && (
              <span className="absolute right-0 top-0 text-xs font-extrabold text-[#febd69]">{wishlist.items.length}</span>
            )}
          </Link>

          {user ? (
            <div className="group relative">
              <button aria-label="Account" className="hidden border border-transparent px-2 py-1 text-left leading-tight hover:border-white sm:block">
                <span className="block text-[11px]">Hello, {(user.full_name || user.email || 'Customer').split(' ')[0]}</span>
                <span className="flex items-center text-xs font-bold">Account <ChevronDown size={12} /></span>
              </button>
              <div className="invisible absolute right-0 top-full z-50 w-52 pt-2 opacity-0 transition-all duration-200 group-hover:visible group-hover:opacity-100">
                <div className="card p-2">
                  <Link to="/account" className="block rounded-lg px-4 py-2 text-sm font-semibold text-earth-800 hover:bg-clay-50">
                    My Account
                  </Link>
                  <Link to="/orders" className="block rounded-lg px-4 py-2 text-sm font-semibold text-earth-800 hover:bg-clay-50">
                    My Orders
                  </Link>
                  {isAdmin && (
                    <Link to="/admin" className="flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold text-clay-700 hover:bg-clay-50">
                      <LayoutDashboard size={14} /> Admin Dashboard
                    </Link>
                  )}
                  <button
                    onClick={handleSignOut}
                    className="flex w-full items-center gap-2 rounded-lg px-4 py-2 text-left text-sm font-semibold text-red-600 hover:bg-red-50"
                  >
                    <LogOut size={14} /> Sign Out
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <Link to="/signin" className="hidden border border-transparent px-2 py-1 leading-tight hover:border-white sm:block">
              <span className="block text-[11px]">Hello, sign in</span>
              <span className="flex items-center text-xs font-bold">Account &amp; Lists <ChevronDown size={12} /></span>
            </Link>
          )}

          <Link to="/orders" className="hidden border border-transparent px-2 py-1 leading-tight hover:border-white lg:block">
            <span className="block text-[11px]">Returns</span>
            <span className="block text-xs font-bold">&amp; Orders</span>
          </Link>
          <Link to="/cart" aria-label="Cart" className="relative flex items-end border border-transparent px-2 py-1 hover:border-white">
            <span className="relative">
              <ShoppingBag size={28} />
              {itemCount > 0 && <span className="absolute left-1/2 top-[-5px] -translate-x-1/2 text-xs font-extrabold text-[#febd69]">{itemCount}</span>}
            </span>
            <span className="hidden text-xs font-bold sm:block">Cart</span>
          </Link>

          <button
            onClick={() => setMobileOpen((o) => !o)}
            aria-label="Menu"
            className="border border-transparent p-2 hover:border-white lg:hidden"
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      <nav className="hidden h-10 items-center gap-1 overflow-x-auto bg-[#232f3e] px-4 lg:flex lg:px-6">
        <Link to="/shop" className="mr-2 flex shrink-0 items-center gap-1.5 border border-transparent px-2 py-1 text-sm font-bold hover:border-white">
          <Menu size={17} /> All
        </Link>
        {navLinks.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            className={({ isActive }) =>
              `shrink-0 border border-transparent px-2 py-1 text-sm hover:border-white ${isActive ? 'text-[#febd69]' : 'text-white'}`
            }
          >
            {link.label}
          </NavLink>
        ))}
        <Link to="/festival" className="ml-auto shrink-0 border border-transparent px-2 py-1 text-sm font-bold text-[#febd69] hover:border-white">
          Festival Deals
        </Link>
      </nav>

      {/* Mobile menu */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-t border-earth-100 bg-white lg:hidden"
          >
            <div className="space-y-1 px-4 py-4">
              <Link to="/shop" onClick={closeMobile} className="block rounded-lg px-3 py-2.5 font-bold text-earth-900 hover:bg-clay-50">
                Shop All
              </Link>
              <Link to="/about" onClick={closeMobile} className="block rounded-lg px-3 py-2.5 font-bold text-earth-900 hover:bg-clay-50">
                About Us
              </Link>
              <Link to="/contact" onClick={closeMobile} className="block rounded-lg px-3 py-2.5 font-bold text-earth-900 hover:bg-clay-50">
                Contact Us
              </Link>
              {user ? (
                <>
                  <Link to="/account" onClick={closeMobile} className="block rounded-lg px-3 py-2.5 font-bold text-earth-900 hover:bg-clay-50">
                    My Account
                  </Link>
                  <Link to="/orders" onClick={closeMobile} className="block rounded-lg px-3 py-2.5 font-bold text-earth-900 hover:bg-clay-50">
                    My Orders
                  </Link>
                  {isAdmin && (
                    <Link to="/admin" onClick={closeMobile} className="block rounded-lg px-3 py-2.5 font-bold text-clay-700 hover:bg-clay-50">
                      Admin Dashboard
                    </Link>
                  )}
                  <button onClick={handleSignOut} className="block w-full rounded-lg px-3 py-2.5 text-left font-bold text-red-600 hover:bg-red-50">
                    Sign Out
                  </button>
                </>
              ) : (
                <Link to="/signin" onClick={closeMobile} className="btn-primary w-full">
                  Sign In / Register
                </Link>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
