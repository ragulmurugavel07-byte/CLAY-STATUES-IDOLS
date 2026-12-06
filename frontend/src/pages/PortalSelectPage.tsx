import { Link, Navigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, LayoutDashboard, ShoppingBag, Sparkles } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

export default function PortalSelectPage() {
  const { user, isAdmin } = useAuth();

  // Admins landing on the chooser go straight to their console
  if (isAdmin) return <Navigate to="/admin" replace />;

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-gradient-to-br from-clay-100 via-cream to-gold-100">
      <span className="pointer-events-none absolute -left-20 top-16 select-none font-display text-[16rem] leading-none text-clay-300/25">
        ॐ
      </span>
      <span className="pointer-events-none absolute -right-10 bottom-0 select-none font-display text-[16rem] leading-none text-gold-300/25">
        ॐ
      </span>

      <header className="relative z-10 mx-auto flex w-full max-w-7xl items-center justify-between px-6 py-6">
        <div className="flex items-center gap-2.5">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-clay-700 font-display text-xl text-cream shadow-card">
            ॐ
          </span>
          <div className="leading-tight">
            <p className="font-display text-xl text-earth-950">Clay Statues &amp; Idols</p>
            <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-clay-600">Handmade with Tradition</p>
          </div>
        </div>
        {user && (
          <span className="badge bg-white/80 text-clay-800">
            Signed in as {user.email || (user.phone ? `+91 ${user.phone}` : user.full_name)}
          </span>
        )}
      </header>

      <main className="relative z-10 mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center px-6 pb-20 text-center">
        <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
          <span className="badge bg-clay-700/10 text-clay-800">
            <Sparkles size={13} className="mr-1" /> Namaste &amp; Welcome
          </span>
          <h1 className="mt-5 font-display text-4xl leading-tight text-earth-950 sm:text-5xl lg:text-6xl">
            Where would you like to go?
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-base text-earth-700 sm:text-lg">
            Choose your doorway — shop handcrafted idols as a customer, or manage the store as an admin.
          </p>
        </motion.div>

        <div className="mt-12 grid w-full gap-6 sm:grid-cols-2">
          <motion.div initial={{ opacity: 0, y: 28 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55, delay: 0.12 }}>
            <Link
              to="/home"
              className="group flex h-full flex-col items-center rounded-3xl border border-clay-100 bg-white/80 p-8 shadow-card backdrop-blur transition-all duration-300 hover:-translate-y-1.5 hover:shadow-card-hover sm:p-10"
            >
              <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-clay-100 text-clay-700 transition-transform duration-300 group-hover:scale-110">
                <ShoppingBag size={28} />
              </span>
              <h2 className="mt-5 font-display text-2xl text-earth-950">Customer Store</h2>
              <p className="mt-2 text-sm leading-relaxed text-earth-600">
                Browse collections, shop idols, diyas and pots, track your orders and more.
              </p>
              <span className="btn-primary mt-6">
                Enter Store <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
              </span>
            </Link>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 28 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55, delay: 0.22 }}>
            <Link
              to="/admin/login"
              className="group flex h-full flex-col items-center rounded-3xl bg-earth-950 p-8 text-cream shadow-card transition-all duration-300 hover:-translate-y-1.5 hover:shadow-card-hover sm:p-10"
            >
              <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-earth-800 text-gold-300 transition-transform duration-300 group-hover:scale-110">
                <LayoutDashboard size={28} />
              </span>
              <h2 className="mt-5 font-display text-2xl">Admin Console</h2>
              <p className="mt-2 text-sm leading-relaxed text-earth-200">
                Manage products, orders, customers, coupons and view sales analytics.
              </p>
              <span className="btn-gold mt-6">
                Admin Login <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
              </span>
            </Link>
          </motion.div>
        </div>
      </main>

      <footer className="relative z-10 pb-6 text-center text-xs font-semibold text-earth-500">
        © {new Date().getFullYear()} Clay Statues &amp; Idols • Ragul M • +91 98945 25130
      </footer>
    </div>
  );
}
