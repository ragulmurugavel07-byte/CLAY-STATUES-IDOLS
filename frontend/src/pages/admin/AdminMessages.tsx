import { useEffect, useState } from 'react';
import { Hammer, Mail, MailOpen } from 'lucide-react';
import { apiRequest } from '@/lib/api';
import { useToast } from '@/contexts/ToastContext';
import type { Order, OrderItem } from '@/lib/types';

interface ContactMessage {
  id: string;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  is_resolved: boolean;
  created_at: string;
}

interface CustomOrder {
  id: string;
  name: string;
  email: string;
  phone: string;
  deity_or_design: string;
  height: string;
  budget: string;
  needed_by: string | null;
  details: string;
  status: string;
  created_at: string;
}

const CUSTOM_STATUSES = ['new', 'quoted', 'in_progress', 'completed', 'declined'] as const;
const CUSTOM_STATUS_LABEL: Record<string, string> = {
  new: 'New',
  quoted: 'Quoted',
  in_progress: 'In Progress',
  completed: 'Completed',
  declined: 'Declined',
};

// Re-use the shared order shape for customer tracking lookups in admin view
export type { Order, OrderItem };

export default function AdminMessages() {
  const { showToast } = useToast();
  const [tab, setTab] = useState<'contact' | 'custom'>('contact');
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [customOrders, setCustomOrders] = useState<CustomOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const data = await apiRequest<{ messages: ContactMessage[]; customOrders: CustomOrder[] }>(
          '/api/admin/messages'
        );
        setMessages(data.messages);
        setCustomOrders(data.customOrders);
      } catch {
        // ignore
      } finally {
        setLoading(false);
      }
    };
    void fetchAll();
  }, []);

  const markResolved = async (m: ContactMessage) => {
    try {
      await apiRequest(`/api/admin/messages/${m.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ is_resolved: !m.is_resolved }),
      });
      setMessages((prev) =>
        prev.map((x) => (x.id === m.id ? { ...x, is_resolved: !x.is_resolved } : x))
      );
    } catch {
      showToast('Could not update the message', 'error');
    }
  };

  const setCustomStatus = async (o: CustomOrder, status: string) => {
    try {
      await apiRequest(`/api/admin/custom-orders/${o.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setCustomOrders((prev) => prev.map((x) => (x.id === o.id ? { ...x, status } : x)));
      showToast(`Request marked ${CUSTOM_STATUS_LABEL[status]}`);
    } catch {
      showToast('Could not update the request', 'error');
    }
  };

  const unread = messages.filter((m) => !m.is_resolved).length;

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <h2 className="mr-3 font-display text-2xl">Messages</h2>
        <button
          onClick={() => setTab('contact')}
          className={`rounded-full px-4 py-2 text-xs font-bold transition-colors ${
            tab === 'contact' ? 'bg-clay-700 text-white' : 'bg-clay-50 text-earth-700 hover:bg-clay-100'
          }`}
        >
          <Mail size={13} className="mr-1 inline" /> Contact Requests
          {unread > 0 && <span className="ml-1.5 rounded-full bg-red-500 px-1.5 text-[10px] text-white">{unread}</span>}
        </button>
        <button
          onClick={() => setTab('custom')}
          className={`rounded-full px-4 py-2 text-xs font-bold transition-colors ${
            tab === 'custom' ? 'bg-clay-700 text-white' : 'bg-clay-50 text-earth-700 hover:bg-clay-100'
          }`}
        >
          <Hammer size={13} className="mr-1 inline" /> Custom Orders
          <span className="ml-1.5 opacity-70">{customOrders.length}</span>
        </button>
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-20 animate-pulse rounded-2xl bg-clay-100" />
          ))}
        </div>
      ) : tab === 'contact' ? (
        messages.length === 0 ? (
          <div className="card p-12 text-center">
            <p className="font-display text-xl text-earth-800">No contact requests yet</p>
            <p className="mt-1 text-sm text-earth-500">Messages from the Contact Us page appear here.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {messages.map((m) => (
              <div key={m.id} className={`card p-5 ${m.is_resolved ? 'opacity-60' : ''}`}>
                <button className="flex w-full flex-wrap items-center justify-between gap-3 text-left" onClick={() => setOpenId(openId === m.id ? null : m.id)}>
                  <div className="flex items-center gap-3">
                    {m.is_resolved ? <MailOpen size={16} className="text-earth-400" /> : <Mail size={16} className="text-clay-600" />}
                    <div>
                      <p className="font-bold text-earth-950">
                        {m.name}
                        {m.subject && <span className="ml-2 text-xs font-semibold text-clay-700">{m.subject}</span>}
                      </p>
                      <p className="text-xs text-earth-500">{m.email}{m.phone ? ` • ${m.phone}` : ''}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-earth-400">{new Date(m.created_at).toLocaleDateString('en-IN')}</span>
                    {!m.is_resolved && <span className="badge bg-red-100 text-red-600">New</span>}
                  </div>
                </button>
                {openId === m.id && (
                  <div className="mt-4 border-t border-earth-100 pt-4">
                    <p className="text-sm leading-relaxed text-earth-700">{m.message}</p>
                    <div className="mt-4 flex flex-wrap gap-2">
                      <a href={`mailto:${m.email}`} className="btn-primary !px-4 !py-2 text-xs">Reply by Email</a>
                      <button onClick={() => markResolved(m)} className="btn-secondary !px-4 !py-2 text-xs">
                        {m.is_resolved ? 'Mark Unresolved' : 'Mark Resolved'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )
      ) : customOrders.length === 0 ? (
        <div className="card p-12 text-center">
          <p className="font-display text-xl text-earth-800">No custom order requests yet</p>
          <p className="mt-1 text-sm text-earth-500">Requests from the Custom Statue Orders page appear here.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {customOrders.map((o) => (
            <div key={o.id} className="card p-5">
              <button className="flex w-full flex-wrap items-center justify-between gap-3 text-left" onClick={() => setOpenId(openId === o.id ? null : o.id)}>
                <div>
                  <p className="font-bold text-earth-950">{o.name} — {o.deity_or_design}</p>
                  <p className="text-xs text-earth-500">
                    {o.email}{o.phone ? ` • ${o.phone}` : ''}
                    {o.height ? ` • ${o.height}` : ''}{o.budget ? ` • ${o.budget}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-earth-400">{new Date(o.created_at).toLocaleDateString('en-IN')}</span>
                  <span className={`badge ${
                    o.status === 'new' ? 'bg-red-100 text-red-600' :
                    o.status === 'completed' ? 'bg-green-100 text-green-700' :
                    o.status === 'declined' ? 'bg-earth-100 text-earth-500' : 'bg-gold-100 text-earth-700'
                  }`}>
                    {CUSTOM_STATUS_LABEL[o.status] ?? o.status}
                  </span>
                </div>
              </button>
              {openId === o.id && (
                <div className="mt-4 border-t border-earth-100 pt-4">
                  <p className="text-sm leading-relaxed text-earth-700">{o.details}</p>
                  {o.needed_by && (
                    <p className="mt-2 text-xs font-bold text-clay-700">Needed by: {new Date(o.needed_by).toLocaleDateString('en-IN')}</p>
                  )}
                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <select
                      value={o.status}
                      onChange={(e) => setCustomStatus(o, e.target.value)}
                      className="input-field !w-auto !py-1.5 text-xs font-bold"
                      aria-label={`Update status for ${o.name}'s request`}
                    >
                      {CUSTOM_STATUSES.map((s) => (
                        <option key={s} value={s}>{CUSTOM_STATUS_LABEL[s]}</option>
                      ))}
                    </select>
                    <a href={`mailto:${o.email}`} className="btn-secondary !px-4 !py-2 text-xs">Reply by Email</a>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
