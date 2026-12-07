import { useState } from 'react';
import { motion } from 'framer-motion';
import { Clock, Mail, MapPin, MessageCircle, Phone, Send } from 'lucide-react';
import { apiRequest } from '@/lib/api';
import { useToast } from '@/contexts/ToastContext';

export default function ContactPage() {
  const { showToast } = useToast();
  const [form, setForm] = useState({ name: '', email: '', phone: '', subject: '', message: '' });
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.message.trim().length < 10) {
      showToast('Please write a slightly longer message', 'error');
      return;
    }
    setSending(true);
    try {
      await apiRequest('/api/contact', {
        method: 'POST',
        body: JSON.stringify({
          name: form.name.trim(),
          email: form.email.trim().toLowerCase(),
          phone: form.phone.trim(),
          subject: form.subject.trim() || 'General enquiry',
          message: form.message.trim(),
        }),
      });
      setSent(true);
      showToast('Message sent! We usually reply within a day.');
    } catch {
      showToast('Could not send your message. Please try again.', 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="mx-auto max-w-2xl text-center">
        <h1 className="font-display text-4xl text-earth-950">Contact Us</h1>
        <p className="mt-3 text-earth-700">
          Questions about an order, a custom idol, or bulk festival orders? We'd love to hear from you.
        </p>
      </div>

      <div className="mt-12 grid gap-8 lg:grid-cols-5">
        {/* Info */}
        <div className="space-y-4 lg:col-span-2">
          {[
            { icon: Phone, title: 'Call Us', lines: ['+91 98945 25130', 'Mon–Sat, 9am–7pm IST'] },
            { icon: Mail, title: 'Email', lines: ['ragulmurugavel07@gmail.com', 'Replies within 24 hours'] },
            { icon: MapPin, title: 'Visit the Atelier', lines: ['748, Road Street, Thideerkuppam', 'Panruti, Cuddalore, Tamil Nadu 607106'] },
            { icon: Clock, title: 'Festival Support', lines: ['Extended hours during Ganesh Chaturthi & Diwali', 'Priority WhatsApp support'] },
          ].map(({ icon: Icon, title, lines }, i) => (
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
                {lines.map((l) => <p key={l} className="text-sm text-earth-600">{l}</p>)}
              </div>
            </motion.div>
          ))}
          <a
            href="https://wa.me/919894525130?text=Hello!%20I%20have%20a%20question%20about%20clay%20idols."
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-center gap-2 rounded-2xl bg-green-600 px-5 py-4 text-sm font-bold text-white shadow transition-all hover:-translate-y-0.5 hover:bg-green-500"
          >
            <MessageCircle size={18} /> Chat with us on WhatsApp
          </a>
        </div>

        {/* Form */}
        <div className="card p-6 sm:p-8 lg:col-span-3">
          {sent ? (
            <div className="flex h-full flex-col items-center justify-center py-10 text-center">
              <span className="flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-green-600">
                <Send size={26} />
              </span>
              <h2 className="mt-5 font-display text-2xl">Message received!</h2>
              <p className="mt-2 max-w-sm text-sm text-earth-600">
                Thank you for reaching out. Our care team will reply to your email within one working day.
              </p>
              <button onClick={() => { setSent(false); setForm({ name: '', email: '', phone: '', subject: '', message: '' }); }}
                className="btn-secondary mt-6 !py-2.5 text-xs">
                Send Another Message
              </button>
            </div>
          ) : (
            <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="input-label">Your Name *</label>
                <input className="input-field" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
              </div>
              <div>
                <label className="input-label">Email *</label>
                <input type="email" className="input-field" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
              </div>
              <div>
                <label className="input-label">Phone</label>
                <input className="input-field" value={form.phone} inputMode="numeric"
                  onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/[^\d]/g, '').slice(0, 10) })} placeholder="Optional" />
              </div>
              <div>
                <label className="input-label">Subject</label>
                <select className="input-field" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })}>
                  <option value="">General enquiry</option>
                  <option value="Order support">Order support</option>
                  <option value="Custom idol request">Custom idol request</option>
                  <option value="Bulk / festival orders">Bulk / festival orders</option>
                  <option value="Damaged item">Damaged item</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="input-label">Message *</label>
                <textarea rows={5} className="input-field" value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  placeholder="Tell us how we can help…" required />
              </div>
              <button type="submit" disabled={sending} className="btn-primary sm:col-span-2">
                {sending ? 'Sending…' : 'Send Message'} <Send size={15} />
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
