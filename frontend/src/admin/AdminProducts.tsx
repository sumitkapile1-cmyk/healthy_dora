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
  mainImage?: string;
};

export default function AdminProducts() {
  const [items, setItems] = useState<Prod[]>([]);
  const [categories, setCategories] = useState<Cat[]>([]);
  const [q, setQ] = useState('');
  const [error, setError] = useState('');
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

  async function toggleStatus(p: Prod) {
    const nextStatus = p.status === 'published' ? 'draft' : 'published';
    await api(`/admin/products/${p._id}`, { method: 'PUT', body: { status: nextStatus } });
    await load();
  }

  return (
    <div className="mx-auto max-w-5xl space-y-8 text-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="eyebrow">CATALOGUE</span>
          <h1 className="font-serif text-3xl font-semibold">Manage Products</h1>
        </div>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search products..."
          className="rounded-full border border-slate-300 bg-white px-4 py-2 text-sm outline-none"
        />
      </div>

      <form onSubmit={createProduct} className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-5 sm:grid-cols-3">
        <input
          required
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          placeholder="Product Name"
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
        />
        <select
          value={form.category}
          onChange={(e) => setForm({ ...form, category: e.target.value })}
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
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
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
        />
        <input
          required
          type="number"
          value={form.price}
          onChange={(e) => setForm({ ...form, price: e.target.value })}
          placeholder="MRP (INR)"
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
        />
        <input
          type="number"
          value={form.salePrice}
          onChange={(e) => setForm({ ...form, salePrice: e.target.value })}
          placeholder="Sale Price (optional)"
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
        />
        <input
          required
          type="number"
          value={form.stockQuantity}
          onChange={(e) => setForm({ ...form, stockQuantity: e.target.value })}
          placeholder="Stock Qty"
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
        />
        <input
          value={form.mainImage}
          onChange={(e) => setForm({ ...form, mainImage: e.target.value })}
          placeholder="Image URL (/images/products/...)"
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm sm:col-span-2"
        />
        <button type="submit" className="rounded-xl bg-emerald-900 px-4 py-2 text-sm font-semibold text-white">
          + Add Product
        </button>
        {error && <p className="text-xs text-rose-700 sm:col-span-3">{error}</p>}
      </form>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="p-3.5">Product</th>
              <th className="p-3.5">Pack</th>
              <th className="p-3.5">Price</th>
              <th className="p-3.5">Stock</th>
              <th className="p-3.5">Status</th>
              <th className="p-3.5">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.map((p) => (
              <tr key={p._id}>
                <td className="flex items-center gap-3 p-3.5 font-medium">
                  <img src={p.mainImage || '/images/hero-dora.jpg'} alt="" className="h-10 w-10 rounded-lg object-contain bg-slate-50" />
                  <span>{p.name}</span>
                </td>
                <td className="p-3.5">{p.packSize}</td>
                <td className="p-3.5">{formatINR(p.salePrice || p.price)}</td>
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
                  <button onClick={() => toggleStatus(p)} className="text-xs font-semibold text-emerald-800 hover:underline">
                    {p.status === 'published' ? 'Set Draft' : 'Publish'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
