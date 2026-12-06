import { useState } from 'react';
import { Plus, Trash2, Upload, X } from 'lucide-react';
import { ApiError, apiRequest } from '@/lib/api';
import type { Product } from '@/lib/types';
import { useToast } from '@/contexts/ToastContext';
import { ProductArtwork } from '@/components/ProductArtwork';

interface Props {
  products: Product[];
  onChanged: () => void;
}

const empty = {
  name: '',
  slug: '',
  description: '',
  deity: '',
  price: '',
  discount_price: '',
  stock: '10',
  size: '',
  weight: '',
  material: 'Natural clay (terracotta)',
  images_text: '',
  is_featured: false,
  is_new_arrival: false,
  is_best_seller: false,
  is_festival_special: false,
  is_active: true,
};

export default function AdminProducts({ products, onChanged }: Props) {
  const { showToast } = useToast();
  const [editing, setEditing] = useState<Product | null>(null);
  const [creating, setCreating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [search, setSearch] = useState('');
  const [form, setForm] = useState({ ...empty });

  const visible = products.filter((p) => p.name.toLowerCase().includes(search.toLowerCase()));

  const startCreate = () => {
    setForm({ ...empty });
    setCreating(true);
    setEditing(null);
  };

  const startEdit = (p: Product) => {
    setForm({
      name: p.name,
      slug: p.slug,
      description: p.description,
      deity: p.deity ?? '',
      price: String(p.price),
      discount_price: p.discount_price != null ? String(p.discount_price) : '',
      stock: String(p.stock),
      size: p.size,
      weight: p.weight,
      material: p.material,
      images_text: p.images.join('\n'),
      is_featured: p.is_featured,
      is_new_arrival: p.is_new_arrival,
      is_best_seller: p.is_best_seller,
      is_festival_special: p.is_festival_special,
      is_active: p.is_active,
    });
    setEditing(p);
    setCreating(false);
  };

  const close = () => {
    setEditing(null);
    setCreating(false);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.price) {
      showToast('Name and price are required', 'error');
      return;
    }
    setBusy(true);
    const payload = {
      name: form.name.trim(),
      slug:
        form.slug.trim() ||
        form.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''),
      description: form.description.trim(),
      category_slug: editing?.category_slug ?? '',
      deity: form.deity.trim() || null,
      price: Number(form.price),
      discount_price: form.discount_price ? Number(form.discount_price) : null,
      stock: Number(form.stock) || 0,
      size: form.size.trim(),
      weight: form.weight.trim(),
      material: form.material.trim() || 'Natural clay (terracotta)',
      images: form.images_text.split('\n').map((s) => s.trim()).filter(Boolean),
      is_featured: form.is_featured,
      is_new_arrival: form.is_new_arrival,
      is_best_seller: form.is_best_seller,
      is_festival_special: form.is_festival_special,
      is_active: form.is_active,
    };

    try {
      if (editing) {
        await apiRequest(`/api/admin/products/${editing.id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
      } else {
        await apiRequest('/api/admin/products', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      showToast(editing ? 'Product updated' : 'Product added to shop');
      close();
      onChanged();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Could not save product';
      showToast(msg, 'error');
    } finally {
      setBusy(false);
    }
  };

  const toggleActive = async (p: Product) => {
    try {
      await apiRequest(`/api/admin/products/${p.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ is_active: !p.is_active }),
      });
      onChanged();
    } catch {
      showToast('Could not update product', 'error');
    }
  };

  const deleteProduct = async (p: Product) => {
    if (!window.confirm(`Hide "${p.name}" from the shop permanently? Order history is kept.`)) return;
    try {
      await apiRequest(`/api/admin/products/${p.id}`, { method: 'DELETE' });
      showToast('Product deleted');
      onChanged();
    } catch {
      showToast('Could not delete product', 'error');
    }
  };

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const parsedImages = form.images_text.split('\n').map((s) => s.trim()).filter(Boolean);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    setUploading(true);
    try {
      const uploadedUrls: string[] = [];
      for (const file of files) {
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result ?? ''));
          reader.onerror = () => reject(new Error('Failed to read file'));
          reader.readAsDataURL(file);
        });
        const res = await apiRequest<{ url: string }>('/api/admin/upload', {
          method: 'POST',
          body: JSON.stringify({ filename: file.name, dataUrl }),
        });
        uploadedUrls.push(res.url);
      }
      const merged = [...parsedImages, ...uploadedUrls].join('\n');
      set('images_text', merged);
      showToast(`${uploadedUrls.length} image${uploadedUrls.length === 1 ? '' : 's'} uploaded`);
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Could not upload image', 'error');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const removeImageAt = (index: number) => {
    const next = parsedImages.filter((_, idx) => idx !== index);
    set('images_text', next.join('\n'));
  };

  const modalOpen = creating || editing != null;

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-2xl">Products ({products.length})</h2>
        <div className="flex w-full flex-wrap gap-3 sm:w-auto">
          <input className="input-field w-full sm:!w-48 !py-2 text-sm" placeholder="Search products…"
            value={search} onChange={(e) => setSearch(e.target.value)} />
          <button onClick={startCreate} className="btn-primary !px-4 !py-2 text-xs">
            <Plus size={14} /> Add Product
          </button>
        </div>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead>
            <tr className="border-b border-earth-100 bg-clay-50 text-xs font-extrabold uppercase tracking-wide text-earth-600">
              <th className="px-4 py-3">Product</th>
              <th className="px-4 py-3">Price</th>
              <th className="px-4 py-3">Stock</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((p) => (
              <tr key={p.id} className="border-b border-earth-50 last:border-0 hover:bg-clay-50/50">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-earth-100">
                      <ProductArtwork seed={p.slug} name={p.name} imageUrl={p.images?.[0]} />
                    </div>
                    <div>
                      <p className="font-bold text-earth-950">{p.name}</p>
                      <p className="text-xs text-earth-400">{p.slug}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <span className="font-bold">₹{p.discount_price ?? p.price}</span>
                  {p.discount_price != null && <span className="ml-1.5 text-xs text-earth-400 line-through">₹{p.price}</span>}
                </td>
                <td className="px-4 py-3">
                  <span className={p.stock === 0 ? 'font-bold text-red-500' : p.stock < 10 ? 'font-bold text-gold-600' : ''}>
                    {p.stock}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <button onClick={() => toggleActive(p)}
                    className={`badge cursor-pointer ${p.is_active ? 'bg-green-100 text-green-700' : 'bg-earth-100 text-earth-500'}`}>
                    {p.is_active ? 'Live' : 'Hidden'}
                  </button>
                </td>
                <td className="px-4 py-3 text-right">
                  <button onClick={() => startEdit(p)} className="rounded-lg px-3 py-1.5 text-xs font-bold text-clay-700 hover:bg-clay-100">
                    Edit
                  </button>
                  <button onClick={() => deleteProduct(p)} aria-label={`Delete ${p.name}`}
                    className="rounded-lg p-1.5 text-red-400 hover:bg-red-50 hover:text-red-600">
                    <Trash2 size={14} />
                  </button>
                </td>
              </tr>
            ))}
            {visible.length === 0 && (
              <tr><td colSpan={5} className="px-4 py-10 text-center text-earth-500">No products match your search.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Editor modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center">
          <div className="absolute inset-0 bg-earth-950/50" onClick={close} />
          <div className="relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl bg-white p-6 shadow-2xl sm:rounded-3xl sm:p-8">
            <div className="mb-5 flex items-center justify-between">
              <h3 className="font-display text-2xl">{editing ? 'Edit Product' : 'New Product'}</h3>
              <button onClick={close} aria-label="Close" className="rounded-full p-2 hover:bg-earth-100"><X size={18} /></button>
            </div>
            <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="input-label">Product Name *</label>
                <input className="input-field" value={form.name} onChange={(e) => set('name', e.target.value)} required />
              </div>
              <div className="sm:col-span-2">
                <label className="input-label">Deity (optional)</label>
                <input className="input-field" value={form.deity} onChange={(e) => set('deity', e.target.value)} placeholder="e.g. Lord Ganesha" />
              </div>
              <div>
                <label className="input-label">Price (₹) *</label>
                <input type="number" min="0" className="input-field" value={form.price} onChange={(e) => set('price', e.target.value)} required />
              </div>
              <div>
                <label className="input-label">Discount Price (₹)</label>
                <input type="number" min="0" className="input-field" value={form.discount_price} onChange={(e) => set('discount_price', e.target.value)} />
              </div>
              <div>
                <label className="input-label">Stock</label>
                <input type="number" min="0" className="input-field" value={form.stock} onChange={(e) => set('stock', e.target.value)} />
              </div>
              <div>
                <label className="input-label">Size</label>
                <input className="input-field" value={form.size} onChange={(e) => set('size', e.target.value)} placeholder="9 inch (23 cm)" />
              </div>
              <div>
                <label className="input-label">Weight</label>
                <input className="input-field" value={form.weight} onChange={(e) => set('weight', e.target.value)} placeholder="850 g" />
              </div>
              <div>
                <label className="input-label">Material</label>
                <input className="input-field" value={form.material} onChange={(e) => set('material', e.target.value)} />
              </div>
              <div className="sm:col-span-2">
                <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                  <label className="input-label !mb-0">Product Pictures</label>
                  <label className="btn-secondary cursor-pointer !px-3 !py-1.5 text-xs">
                    <Upload size={13} /> {uploading ? 'Uploading…' : 'Upload from device'}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      multiple
                      onChange={handleImageUpload}
                      disabled={uploading}
                      className="hidden"
                    />
                  </label>
                </div>
                {parsedImages.length > 0 && (
                  <div className="mb-2 flex flex-wrap gap-2">
                    {parsedImages.map((url, idx) => (
                      <div key={`${url}-${idx}`} className="relative h-16 w-16 overflow-hidden rounded-lg border border-earth-200 bg-clay-50">
                        <img src={url} alt={`Preview ${idx + 1}`} className="h-full w-full object-cover" />
                        <button
                          type="button"
                          onClick={() => removeImageAt(idx)}
                          aria-label="Remove image"
                          className="absolute right-0.5 top-0.5 rounded-full bg-earth-950/75 p-0.5 text-white hover:bg-red-600"
                        >
                          <X size={11} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                <textarea rows={2} className="input-field" value={form.images_text}
                  onChange={(e) => set('images_text', e.target.value)}
                  placeholder="https://… or /uploads/… (one per line, or upload from your device above)" />
              </div>
              <div className="sm:col-span-2">
                <label className="input-label">Description</label>
                <textarea rows={3} className="input-field" value={form.description} onChange={(e) => set('description', e.target.value)} />
              </div>
              <div className="flex flex-wrap gap-4 sm:col-span-2">
                {([
                  ['is_featured', 'Featured'],
                  ['is_new_arrival', 'New Arrival'],
                  ['is_best_seller', 'Best Seller'],
                  ['is_festival_special', 'Festival Special'],
                  ['is_active', 'Live in shop'],
                ] as const).map(([key, label]) => (
                  <label key={key} className="flex items-center gap-2 text-sm font-semibold text-earth-800">
                    <input type="checkbox" checked={form[key]} onChange={(e) => set(key, e.target.checked)}
                      className="h-4 w-4 rounded border-earth-300 text-clay-700 focus:ring-clay-500" />
                    {label}
                  </label>
                ))}
              </div>
              <button type="submit" disabled={busy} className="btn-primary sm:col-span-2">
                {busy ? 'Saving…' : editing ? 'Save Changes' : 'Add Product'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
