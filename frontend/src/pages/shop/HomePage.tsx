import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Award, ChevronRight, Sparkles, Truck, HeartHandshake } from 'lucide-react';
import { apiRequest } from '@/lib/api';
import { useProducts } from '@/hooks/useProducts';
import ProductCard from '@/components/ProductCard';
import { StarRating } from '@/components/StarRating';
import type { Review } from '@/lib/types';

const instagramSnippets = [
  '#clayart', '#ganesha', '#handmade', '#terracotta', '#diya', '#artisan', '#mandir', '#pottery',
];

const amazonCategories = [
  { title: 'Traditional Idols', link: '/shop', label: 'Shop Ganesha, Krishna & Shiva', accent: 'from-[#efe0cf] to-[#b8683f]' },
  { title: 'Festival Specials', link: '/festival', label: 'Up to 20% off', accent: 'from-[#f8dfad] to-[#d58a28]' },
  { title: 'Clay Decor', link: '/shop?q=clay', label: 'Handmade for every room', accent: 'from-[#dce7d3] to-[#6f8a5b]' },
  { title: 'Diya & Lamps', link: '/shop?q=diya', label: 'Light up your celebration', accent: 'from-[#f7d3b2] to-[#a84a2c]' },
];

function SectionHeader({ title, subtitle, link }: { title: string; subtitle?: string; link?: string }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className="section-title">{title}</h2>
        {subtitle && <p className="mt-1.5 text-sm text-earth-600 sm:text-base">{subtitle}</p>}
      </div>
      {link && (
        <Link to={link} className="group inline-flex items-center gap-1 text-sm font-bold text-clay-700 hover:text-clay-800">
          View All
          <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
        </Link>
      )}
    </div>
  );
}

export default function HomePage() {
  const { products, loading } = useProducts();
  const [testimonials, setTestimonials] = useState<Review[]>([]);

  useEffect(() => {
    apiRequest<Review[]>('/api/reviews?limit=4')
      .then((data) => setTestimonials(data))
      .catch(() => {});
  }, []);

  const newArrivals = useMemo(() => products.filter((p) => p.is_new_arrival).slice(0, 8), [products]);
  const bestSellers = useMemo(() => products.filter((p) => p.is_best_seller).slice(0, 8), [products]);
  const ganesha = useMemo(() => products.filter((p) => p.category_slug === 'ganesha').slice(0, 4), [products]);
  const clayArt = useMemo(
    () => products.filter((p) => ['clay-decor', 'clay-pots', 'lamps'].includes(p.category_slug)).slice(0, 4),
    [products]
  );

  return (
    <div>
      {/* Hero */}
      <section className="bg-[#e3e6e6] pb-6">
        <div className="mx-auto max-w-[1500px] px-3 sm:px-4 lg:px-6">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="relative min-h-[280px] overflow-hidden rounded-b-lg bg-[linear-gradient(115deg,#7b2f22_0%,#a84c2e_55%,#ddb15a_100%)] sm:min-h-[360px] lg:min-h-[420px]"
          >
            <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'radial-gradient(circle at 80% 20%, white 0 2px, transparent 3px)' }} />
            <span className="pointer-events-none absolute -bottom-24 right-[-20px] select-none font-display text-[16rem] leading-none text-white/10 sm:text-[22rem]">ॐ</span>
            <div className="relative z-10 max-w-2xl px-6 py-10 sm:px-12 sm:py-14 lg:px-16 lg:py-20">
              <span className="inline-flex items-center rounded bg-[#ffd814] px-2.5 py-1 text-xs font-extrabold text-[#0f1111]">
                <Sparkles size={13} className="mr-1" /> Festival special
              </span>
              <h1 className="mt-4 max-w-xl font-display text-4xl leading-tight text-white sm:text-5xl lg:text-6xl">
                Handmade idols for every sacred home
              </h1>
              <p className="mt-4 max-w-lg text-sm leading-relaxed text-white/90 sm:text-base">
                Natural clay. Traditional craft. Blessed with devotion.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link to="/shop" className="rounded-md bg-[#ffd814] px-6 py-3 text-sm font-extrabold text-[#0f1111] shadow transition-colors hover:bg-[#f7ca00]">
                  Shop today&apos;s deals
                </Link>
                <Link to="/festival" className="rounded-md border border-white/70 px-6 py-3 text-sm font-bold text-white hover:bg-white/10">
                  Explore festival collection
                </Link>
              </div>
            </div>
          </motion.div>

          <div className="-mt-16 relative z-20 grid grid-cols-2 gap-3 px-2 md:grid-cols-4 sm:px-4">
            {amazonCategories.map((category) => (
              <Link key={category.title} to={category.link} className="group rounded-sm bg-white p-4 shadow-[0_1px_4px_rgba(15,17,17,.18)] sm:p-5">
                <h2 className="font-body text-base font-extrabold text-[#0f1111] sm:text-xl">{category.title}</h2>
                <div className={`mt-3 aspect-[16/10] overflow-hidden rounded-sm bg-gradient-to-br ${category.accent}`}>
                  <div className="flex h-full items-center justify-center font-display text-5xl text-white/90">ॐ</div>
                </div>
                <p className="mt-3 text-xs font-bold text-[#007185] group-hover:text-[#c45500] group-hover:underline sm:text-sm">{category.label}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Best sellers */}
      <section className="bg-clay-50/70 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <SectionHeader title="Best Selling Products" subtitle="Our most-loved idols and clay art this season" link="/shop" />
          {loading ? (
            <p className="text-center text-earth-600">Loading beautiful things…</p>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
              {bestSellers.map((p) => <ProductCard key={p.id} product={p} />)}
            </div>
          )}
        </div>
      </section>

      {/* Festival banner */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-clay-800 via-clay-700 to-gold-600 px-6 py-12 text-center sm:px-12 sm:py-16"
        >
          <span className="pointer-events-none absolute -left-10 -top-10 font-display text-[10rem] text-white/10">ॐ</span>
          <span className="pointer-events-none absolute -bottom-14 -right-6 font-display text-[10rem] text-white/10">ॐ</span>
          <span className="badge bg-white/15 text-cream">Festival Special Collection</span>
          <h2 className="mx-auto mt-4 max-w-2xl font-display text-3xl text-cream sm:text-4xl">
            Celebrate with idols that return to the earth
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-cream/90 sm:text-base">
            Eco-friendly festival idols, diya sets and Lakshmi-Ganesha pairs — up to 20% off with code{' '}
            <span className="font-extrabold text-gold-200">DIWALI20</span>
          </p>
          <Link to="/festival" className="btn-gold mt-8">
            Shop Festival Collection <ChevronRight size={16} />
          </Link>
        </motion.div>
      </section>

      {/* New arrivals */}
      <section className="mx-auto max-w-7xl px-4 pb-4 sm:px-6">
        <SectionHeader title="New Arrivals" subtitle="Fresh from the artisan's wheel this month" link="/shop" />
        {loading ? (
          <p className="text-center text-earth-600">Loading…</p>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
            {newArrivals.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        )}
      </section>

      {/* God idols collection */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <SectionHeader
          title="Traditional God Idols Collection"
          subtitle="Ganesha, Krishna, Shiva and Devi — moulded with devotion"
          link="/shop"
        />
        <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
          {ganesha.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      </section>

      {/* Handmade clay art collection */}
      <section className="bg-clay-50/70 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <SectionHeader
            title="Handmade Clay Art Collection"
            subtitle="Decor, pots and lamps — everyday art from earth and water"
            link="/shop"
          />
          <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
            {clayArt.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <SectionHeader title="What Our Customers Say" subtitle="Real reviews from verified buyers" />
        {testimonials.length === 0 ? (
          <div className="card p-10 text-center">
            <p className="font-display text-xl text-earth-800">No reviews yet</p>
            <p className="mt-2 text-sm text-earth-600">
              Be the first to share your experience — reviews appear here and on each product page.
            </p>
            <Link to="/shop" className="btn-primary mt-6">Shop Now</Link>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {testimonials.map((t, i) => (
              <motion.div
                key={t.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08 }}
                className="card flex flex-col p-6"
              >
                <StarRating rating={t.rating} />
                {t.title && <p className="mt-3 font-bold text-earth-950">{t.title}</p>}
                <p className="mt-2 flex-1 text-sm leading-relaxed text-earth-700">“{t.comment}”</p>
                <div className="mt-5 flex items-center gap-3 border-t border-earth-100 pt-4">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-clay-100 font-display text-lg text-clay-700">
                    {t.user_name.charAt(0).toUpperCase()}
                  </span>
                  <div>
                    <p className="text-sm font-extrabold text-earth-950">{t.user_name}</p>
                    <p className="text-xs text-earth-500">Verified buyer</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </section>

      {/* Instagram gallery */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
        <SectionHeader title="Follow Our Craft" subtitle="@claystatuesidols on Instagram" />
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
          {instagramSnippets.map((tag, i) => (
            <motion.a
              key={tag}
              href="https://instagram.com"
              target="_blank"
              rel="noreferrer"
              initial={{ opacity: 0, scale: 0.9 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.04 }}
              whileHover={{ y: -4 }}
              className="relative flex aspect-square items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-clay-300 to-clay-700 shadow-card"
            >
              <span className="font-display text-lg text-cream/95">{tag}</span>
            </motion.a>
          ))}
        </div>
      </section>

      {/* Trust strip */}
      <section className="border-y border-clay-100 bg-white/60 py-10">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 text-center sm:grid-cols-3 sm:px-6">
          {[
            { icon: Award, title: 'Authentic Handicraft', text: 'Every piece hand-moulded and painted — never factory moulded.' },
            { icon: Truck, title: 'Damage-safe Delivery', text: 'Multi-layer eco packaging with free shipping above ₹1,999.' },
            { icon: HeartHandshake, title: 'Artisan First', text: '70% of every rupee goes directly to the artisan family.' },
          ].map(({ icon: Icon, title, text }) => (
            <div key={title} className="flex flex-col items-center gap-2">
              <span className="rounded-full bg-clay-100 p-3 text-clay-700">
                <Icon size={22} />
              </span>
              <h3 className="font-display text-lg">{title}</h3>
              <p className="max-w-xs text-sm text-earth-600">{text}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
