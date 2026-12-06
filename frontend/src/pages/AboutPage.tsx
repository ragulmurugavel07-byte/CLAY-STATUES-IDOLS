import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Award, HeartHandshake, Leaf, Sparkles } from 'lucide-react';

const values = [
  { icon: Leaf, title: 'Earth-Friendly Always', text: 'Every idol is pure natural clay with mineral colours — it returns to the river without a trace of harm.' },
  { icon: HeartHandshake, title: 'Artisan Families First', text: 'We partner directly with 500+ artisan families in Kumartuli and Bankura, paying fair wages year-round.' },
  { icon: Award, title: 'Handmade, Never Moulded', text: 'No factory moulds or plaster of Paris. Each piece carries the fingerprint of the artisan who shaped it.' },
  { icon: Sparkles, title: 'Blessed by Tradition', text: 'Our craft is over 500 years old — every idol is shaped with the same devotion as the first.' },
];

const timeline = [
  { year: '2016', text: 'Founded as a single stall outside Kumartuli, Kolkata.' },
  { year: '2019', text: 'Moved fully online; first 1,000 idols shipped across India.' },
  { year: '2022', text: 'Partner network grew to 300 artisan families across 4 states.' },
  { year: '2025', text: '12,000+ homes blessed; eco-immersion program launched with local trusts.' },
];

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="mx-auto max-w-3xl text-center">
        <span className="badge bg-clay-100 text-clay-800">Our Story</span>
        <h1 className="mt-4 font-display text-4xl text-earth-950 sm:text-5xl">
          Keeping a 500-year-old craft alive, one idol at a time
        </h1>
        <p className="mt-5 text-base leading-relaxed text-earth-700">
          Clay Statues &amp; Idols began with a simple belief: the gods we welcome home should be made
          of the same earth that sustains us. What started as a single artisan stall in Kolkata's
          Kumartuli quarter is now a family of makers shipping handcrafted devotion across India.
        </p>
      </div>

      {/* Values */}
      <div className="mt-14 grid gap-6 sm:grid-cols-2">
        {values.map(({ icon: Icon, title, text }, i) => (
          <motion.div
            key={title}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.08 }}
            className="card flex gap-4 p-6"
          >
            <span className="shrink-0 rounded-full bg-clay-100 p-3 text-clay-700"><Icon size={22} /></span>
            <div>
              <h3 className="font-display text-lg">{title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-earth-600">{text}</p>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Stats */}
      <div className="mt-14 rounded-3xl bg-gradient-to-r from-clay-800 to-clay-600 px-8 py-12 text-center text-cream">
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
          {[
            { value: '500+', label: 'Artisan Families' },
            { value: '12,000+', label: 'Happy Homes' },
            { value: '28', label: 'States Delivered' },
            { value: '100%', label: 'Eco-Friendly' },
          ].map((s) => (
            <div key={s.label}>
              <p className="font-display text-3xl text-gold-300 sm:text-4xl">{s.value}</p>
              <p className="mt-1 text-xs font-bold uppercase tracking-widest text-cream/80">{s.label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Timeline */}
      <div className="mt-14 grid gap-10 lg:grid-cols-2">
        <div>
          <h2 className="section-title">The Journey</h2>
          <div className="mt-6 space-y-6 border-l-2 border-clay-200 pl-6">
            {timeline.map((t) => (
              <div key={t.year} className="relative">
                <span className="absolute -left-[31px] top-1 h-4 w-4 rounded-full border-2 border-clay-600 bg-cream" />
                <p className="font-display text-xl text-clay-800">{t.year}</p>
                <p className="mt-1 text-sm text-earth-600">{t.text}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="card flex flex-col justify-center p-8">
          <h2 className="font-display text-2xl">How each idol is born</h2>
          <ol className="mt-5 space-y-4 text-sm text-earth-700">
            {[
              'Riverbed clay is cleaned, kneaded and aged for weeks.',
              'The artisan hand-shapes the form — no moulds, ever.',
              'Pieces sun-dry for five days in the winter breeze.',
              'Natural mineral paints bring the deity to life.',
              'A blessing ceremony, careful packing, and it travels to your home.',
            ].map((step, i) => (
              <li key={i} className="flex gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-clay-700 text-[11px] font-extrabold text-white">
                  {i + 1}
                </span>
                {step}
              </li>
            ))}
          </ol>
          <Link to="/shop" className="btn-primary mt-7 self-start">Meet the Collection</Link>
        </div>
      </div>
    </div>
  );
}
