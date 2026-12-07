import { useState } from 'react';
import { motion } from 'framer-motion';
import { Hammer, Ruler, IndianRupee, CalendarDays } from 'lucide-react';
import { apiRequest } from '@/lib/api';
import { useToast } from '@/contexts/ToastContext';

export default function CustomOrderPage() {
  const { showToast } = useToast();
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    deity_or_design: '',
    height: '',
    budget: '',
    needed_by: '',
    details: '',
  });
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.details.trim().length < 15) {
      showToast('Please describe your custom idol in a few more words', 'error');
      return;
    }
    setSending(true);
    try {
      await apiRequest('/api/custom-orders', {
        method: 'POST',
        body: JSON.stringify({
          name: form.name.trim(),
          email: form.email.trim().toLowerCase(),
          phone: form.phone.trim(),
          deity_or_design: form.deity_or_design.trim(),
          height: form.height.trim(),
          budget: form.budget.trim(),
          needed_by: form.needed_by || null,
          details: form.details.trim(),
        }),
      });
      setSent(true);
      showToast('Request received! Our artisans will reply with a quote.');
    } catch {
      showToast('Could not submit your request. Please try again.', 'error');
    } finally {
      setSending(false);
    }
  };

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((prev) => ({ ...prev, [key]: e.target.value }));

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="mx-auto max-w-2xl text-center">
        <span className="badge bg-clay-100 text-clay-800"><Hammer size={12} className="mr-1" /> Made Just For You</span>
        <h1 className="mt-4 font-display text-4xl text-earth-950">Custom Statue Orders</h1>
        <p className="mt-3 text-earth-700">
          Dream of a specific deity, size or family idol? Our master artisans shape it by hand —
          from a 20 cm desk Ganesha to a 4 ft temple piece.
        </p>
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-5">
        {/* How it works */}
        <div className="space-y-4 lg:col-span-2">
          {[
            { icon: Hammer, title: '1. Tell us your vision', text: 'Share the deity, size, occasion and any reference photos in the form.' },
            { icon: Ruler, title: '2. Get a quote in 24h', text: 'Our artisans confirm feasibility and price. No payment needed yet.' },
            { icon: IndianRupee, title: '3. Approve & pay 30%', text: 'We start shaping once the advance is confirmed via Razorpay.' },
            { icon: CalendarDays, title: '4. Delivery in 2–4 weeks', text: 'Progress photos are shared at every stage before careful dispatch.' },
          ].map(({ icon: Icon, title, text }, i) => (
            <motion.div
              key={title}
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.07 }}
              className="card flex gap-4 p-5"
            >
              <span className="shrink-0 rounded-full bg-clay-100 p-3 text-clay-700"><Icon size={18} /></span>
              <div>
                <h3 className="font-bold text-earth-950">{title}</h3>
                <p className="text-sm text-earth-600">{text}</p>
              </div>
            </motion.div>
          ))}
          <div className="rounded-2xl bg-gold-100 p-5 text-sm text-earth-800">
            <p className="font-extrabold">Popular custom requests:</p>
            <p className="mt-1">Family-name Ganesha sets, ishta-devata idols, Griha Pravesh Lakshmi pairs,
            temple-size Shivling, wedding return-gift miniatures.</p>
          </div>
        </div>

        {/* Form */}
        <div className="card p-6 sm:p-8 lg:col-span-3">
          {sent ? (
            <div className="flex h-full flex-col items-center justify-center py-10 text-center">
              <span className="flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-green-600">
                <Hammer size={26} />
              </span>
              <h2 className="mt-5 font-display text-2xl">Request received!</h2>
              <p className="mt-2 max-w-sm text-sm text-earth-600">
                Our master artisan will email you a quote with sketches within one working day.
              </p>
              <button onClick={() => { setSent(false); }} className="btn-secondary mt-6 !py-2.5 text-xs">
                Submit Another Request
              </button>
            </div>
          ) : (
            <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="input-label">Your Name *</label>
                <input className="input-field" value={form.name} onChange={set('name')} required />
              </div>
              <div>
                <label className="input-label">Email *</label>
                <input type="email" className="input-field" value={form.email} onChange={set('email')} required />
              </div>
              <div>
                <label className="input-label">Phone</label>
                <input className="input-field" value={form.phone} inputMode="numeric"
                  onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value.replace(/[^\d]/g, '').slice(0, 10) }))} />
              </div>
              <div>
                <label className="input-label">Deity / Design *</label>
                <input className="input-field" value={form.deity_or_design} onChange={set('deity_or_design')}
                  placeholder="e.g. Ganesha with modak, Radha-Krishna pair" required />
              </div>
              <div>
                <label className="input-label">Approx. Height</label>
                <select className="input-field" value={form.height} onChange={set('height')}>
                  <option value="">Select size</option>
                  <option value="Under 1 ft">Under 1 ft</option>
                  <option value="1–2 ft">1–2 ft</option>
                  <option value="2–3 ft">2–3 ft</option>
                  <option value="Above 3 ft">Above 3 ft</option>
                </select>
              </div>
              <div>
                <label className="input-label">Budget Range</label>
                <select className="input-field" value={form.budget} onChange={set('budget')}>
                  <option value="">Select budget</option>
                  <option value="Under ₹2,000">Under ₹2,000</option>
                  <option value="₹2,000 – ₹5,000">₹2,000 – ₹5,000</option>
                  <option value="₹5,000 – ₹15,000">₹5,000 – ₹15,000</option>
                  <option value="Above ₹15,000">Above ₹15,000</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="input-label">Needed By</label>
                <input type="date" className="input-field" value={form.needed_by} onChange={set('needed_by')} />
              </div>
              <div className="sm:col-span-2">
                <label className="input-label">Describe Your Custom Idol *</label>
                <textarea rows={5} className="input-field" value={form.details} onChange={set('details')}
                  placeholder="Occasion, posture, colours, pose details, anything special…" required />
              </div>
              <button type="submit" disabled={sending} className="btn-primary sm:col-span-2">
                {sending ? 'Sending…' : 'Request Custom Quote'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
