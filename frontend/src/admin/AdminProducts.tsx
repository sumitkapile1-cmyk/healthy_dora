import { FormEvent, useEffect, useState } from 'react';
import { errorText } from '../context/Auth';
import { api } from '../services/api';
import { formatINR } from '../utils/helpers';

type Cat = { _id: string; name: string };
type Prod = {
  _id: string;
  name: string;
  slug: string;
  category: Cat | string;
  packSize?: string;
  price: number;
  salePrice?: number;
  stockQuantity: number;
  status: 'draft' | 'published' | 'archived';
  isFeatured?: boolean;
  description?: string;
  mainImage?: string;
};

export default function AdminProducts() {
  const [items, setItems] = useState<Prod[]>([]);
  const [categories, setCategories] = useState<Cat[]>([]);
  const [q, setQ] = useState('');
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<Prod | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Prod | null>(null);
  const [form, setForm] = useState({
    name: '',
    category: '',
    packSize: '100 g',
    price: '249',
    salePrice: '',
    stockQuantity: '40',
    mainImage: '/images/products/mango-powder.jpg',
    status: 'published',
  });

  async function load() {
    const [pRes, cRes] = await Promise.all([
      api<{ items: Prod[] }>(`/admin/products${q ? `?q=${encodeURIComponent(q)}` : ''}`),
      api<{ categories: Cat[] }>('/categories'),
    ]);
    setItems(pRes.items || []);
    setCategories(cRes.categories || []);
    if (!form.category && cRes.categories?.[0]) {
      setForm((f) => ({ ...f, category: cRes.categories[0]._id }));
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  async function createProduct(e: FormEvent) {
    e.preventDefault();
    setError('');
    try {
      await api('/admin/products', {
        method: 'POST',
        body: {
          name: form.name,
          category: form.category,
          packSize: form.packSize,
          price: Number(form.price),
          salePrice: form.salePrice ? Number(form.salePrice) : undefined,
          stockQuantity: Number(form.stockQuantity),
          mainImage: form.mainImage,
          status: form.status,
        },
      });
      setForm({ ...form, name: '' });
      await load();
    } catch (err) {
      setError(errorText(err));
    }
  }

  async function saveEdit(e: FormEvent) {
    e.preventDefault();
    if (!editing) return;
    await api(`/admin/products/${editing._id}`, {
      method: 'PUT',
      body: {
        name: editing.name,
        category: typeof editing.category === 'string' ? editing.category : editing.category._id,
        packSize: editing.packSize,
        price: Number(editing.price),
        salePrice: editing.salePrice ? Number(editing.salePrice) : undefined,
        stockQuantity: Number(editing.stockQuantity),
        mainImage: editing.mainImage,
        description: editing.description,
        isFeatured: Boolean(editing.isFeatured),
        status: editing.status,
      },
    });
    setEditing(null);
    await load();
  }

  async function archiveProduct() {
    if (!confirmDelete) return;
    await api(`/admin/products/${confirmDelete._id}`, { method: 'DELETE' });
    setConfirmDelete(null);
    await load();
  }

  async function toggleStatus(p: Prod) {
    const nextStatus = p.status === 'published' ? 'draft' : 'published';
    await api(`/admin/products/${p._id}`, { method: 'PUT', body: { status: nextStatus } });
    await load();
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="eyebrow">CATALOGUE</span>
          <h1 className="font-serif text-3xl font-semibold">Manage Products ({items.length})</h1>
        </div>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search products..."
          className="rounded-full border border-slate-300 bg-white px-4 py-2 text-sm text-slate-900 outline-none"
        />
      </div>

      <form onSubmit={createProduct} className="admin-card-3d grid gap-3 p-5 text-slate-900 sm:grid-cols-3">
        <input
          required
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          placeholder="Product Name"
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
        />
        <select
          value={form.category}
          onChange={(e) => setForm({ ...form, category: e.target.value })}
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
        >
          {categories.map((c) => (
            <option key={c._id} value={c._id}>
              {c.name}
            </option>
          ))}
        </select>
        <input
          required
          value={form.packSize}
          onChange={(e) => setForm({ ...form, packSize: e.target.value })}
          placeholder="Pack Size (e.g. 250 g)"
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
        />
        <input
          required
          type="number"
          value={form.price}
          onChange={(e) => setForm({ ...form, price: e.target.value })}
          placeholder="MRP (INR)"
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
        />
        <input
          type="number"
          value={form.salePrice}
          onChange={(e) => setForm({ ...form, salePrice: e.target.value })}
          placeholder="Sale Price (optional)"
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
        />
        <input
          required
          type="number"
          value={form.stockQuantity}
          onChange={(e) => setForm({ ...form, stockQuantity: e.target.value })}
          placeholder="Stock Qty"
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
        />
        <input
          value={form.mainImage}
          onChange={(e) => setForm({ ...form, mainImage: e.target.value })}
          placeholder="Image URL (/images/products/...)"
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm sm:col-span-2"
        />
        <button type="submit" className="rounded-xl bg-[#08291d] px-4 py-2 text-sm font-semibold text-gold hover:bg-[#061b13]">
          + Add Product
        </button>
        {error && <p className="text-xs text-rose-700 sm:col-span-3">{error}</p>}
      </form>

      <div className="admin-card-3d overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-black/5 text-xs uppercase opacity-70">
            <tr>
              <th className="p-3.5">Product</th>
              <th className="p-3.5">Pack</th>
              <th className="p-3.5">Price</th>
              <th className="p-3.5">Stock</th>
              <th className="p-3.5">Status</th>
              <th className="p-3.5">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/10">
            {items.map((p) => (
              <tr key={p._id} className="hover:bg-black/5">
                <td className="flex items-center gap-3 p-3.5 font-medium">
                  <img src={p.mainImage || '/images/hero-dora.jpg'} alt="" className="h-10 w-10 rounded-lg bg-cream object-contain p-0.5" />
                  <div>
                    <p className="font-semibold">{p.name}</p>
                    {p.isFeatured && <span className="text-[10px] font-bold uppercase text-amber-600">★ Featured</span>}
                  </div>
                </td>
                <td className="p-3.5">{p.packSize}</td>
                <td className="p-3.5 font-semibold">{formatINR(p.salePrice || p.price)}</td>
                <td className="p-3.5">{p.stockQuantity}</td>
                <td className="p-3.5">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase ${
                      p.status === 'published' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {p.status}
                  </span>
                </td>
                <td className="p-3.5">
                  <div className="flex flex-wrap gap-2 text-xs">
                    <button type="button" onClick={() => setEditing({ ...p })} className="font-semibold text-emerald-700 hover:underline">
                      Edit
                    </button>
                    <button type="button" onClick={() => void toggleStatus(p)} className="font-semibold text-amber-700 hover:underline">
                      {p.status === 'published' ? 'Draft' : 'Publish'}
                    </button>
                    <button type="button" onClick={() => setConfirmDelete(p)} className="font-semibold text-rose-700 hover:underline">
                      Archive
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Edit Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4" role="dialog" aria-modal="true">
          <form onSubmit={saveEdit} className="w-full max-w-lg space-y-3 rounded-2xl bg-white p-6 text-slate-900 shadow-2xl">
            <h2 className="font-serif text-2xl font-bold">Edit Product</h2>
            <input required value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} placeholder="Name" className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
            <div className="grid grid-cols-2 gap-3">
              <input value={editing.packSize || ''} onChange={(e) => setEditing({ ...editing, packSize: e.target.value })} placeholder="Pack Size" className="rounded-xl border border-slate-300 px-3 py-2 text-sm" />
              <input type="number" value={editing.stockQuantity} onChange={(e) => setEditing({ ...editing, stockQuantity: Number(e.target.value) })} placeholder="Stock" className="rounded-xl border border-slate-300 px-3 py-2 text-sm" />
              <input type="number" value={editing.price} onChange={(e) => setEditing({ ...editing, price: Number(e.target.value) })} placeholder="MRP" className="rounded-xl border border-slate-300 px-3 py-2 text-sm" />
              <input type="number" value={editing.salePrice || ''} onChange={(e) => setEditing({ ...editing, salePrice: Number(e.target.value) || undefined })} placeholder="Sale Price" className="rounded-xl border border-slate-300 px-3 py-2 text-sm" />
            </div>
            <input value={editing.mainImage || ''} onChange={(e) => setEditing({ ...editing, mainImage: e.target.value })} placeholder="Image URL" className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
            <textarea rows={3} value={editing.description || ''} onChange={(e) => setEditing({ ...editing, description: e.target.value })} placeholder="Description" className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
            <label className="flex items-center gap-2 text-xs font-semibold">
              <input type="checkbox" checked={Boolean(editing.isFeatured)} onChange={(e) => setEditing({ ...editing, isFeatured: e.target.checked })} />
              Mark as Featured Product
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditing(null)} className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold">Cancel</button>
              <button type="submit" className="rounded-xl bg-[#08291d] px-5 py-2 text-xs font-semibold text-gold">Save Changes</button>
            </div>
          </form>
        </div>
      )}

      {/* Confirm Archive Modal */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 text-slate-900 shadow-2xl">
            <h2 className="font-serif text-xl font-bold">Archive {confirmDelete.name}?</h2>
            <p className="mt-2 text-xs text-slate-600">This removes the product from the public storefront while preserving existing order history.</p>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setConfirmDelete(null)} className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold">Cancel</button>
              <button type="button" onClick={() => void archiveProduct()} className="rounded-xl bg-rose-700 px-4 py-2 text-xs font-semibold text-white">Confirm Archive</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
