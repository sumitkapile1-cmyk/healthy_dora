import { FormEvent, useEffect, useState } from 'react';
import { errorText } from '../context/Auth';
import { api, apiPeek } from '../services/api';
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

function compressImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        const max = 720;
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(String(reader.result));
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.84));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export default function AdminProducts() {
  const cachedProds = apiPeek<{ items: Prod[] }>('/admin/products');
  const cachedCats = apiPeek<{ categories: Cat[] }>('/categories');
  const [items, setItems] = useState<Prod[]>(() => cachedProds?.items || []);
  const [categories, setCategories] = useState<Cat[]>(() => cachedCats?.categories || []);
  const [q, setQ] = useState('');
  const [error, setError] = useState('');
  const [dragging, setDragging] = useState(false);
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

  async function deleteProduct(permanent: boolean) {
    if (!confirmDelete) return;
    setError('');
    try {
      await api(`/admin/products/${confirmDelete._id}${permanent ? '?permanent=true' : ''}`, {
        method: 'DELETE',
      });
      setConfirmDelete(null);
      await load();
    } catch (err) {
      setError(errorText(err));
      setConfirmDelete(null);
    }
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
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={async (e) => {
            e.preventDefault();
            setDragging(false);
            const file = e.dataTransfer.files?.[0];
            if (file && file.type.startsWith('image/')) {
              const dataUrl = await compressImageFile(file);
              setForm((f) => ({ ...f, mainImage: dataUrl }));
            }
          }}
          className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-dashed p-3 transition sm:col-span-2 ${
            dragging ? 'border-[#5b0a22] bg-[#f4c9c7]/30' : 'border-slate-300 bg-slate-50/70'
          }`}
        >
          <div className="flex items-center gap-3">
            <img src={form.mainImage || '/images/hero-dora.jpg'} alt="Preview" className="h-12 w-12 rounded-xl border bg-white object-contain p-0.5" />
            <div className="text-xs">
              <p className="font-semibold text-slate-800">Drag &amp; drop product image here</p>
              <p className="text-slate-500">or click Browse / paste URL below</p>
            </div>
          </div>
          <label className="cursor-pointer rounded-xl border border-[#5b0a22]/30 bg-white px-3 py-1.5 text-xs font-semibold text-[#5b0a22] hover:bg-[#fbf2f0]">
            Browse Image
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (file) {
                  const dataUrl = await compressImageFile(file);
                  setForm((f) => ({ ...f, mainImage: dataUrl }));
                }
              }}
            />
          </label>
        </div>
        <button type="submit" className="rounded-xl bg-[#5b0a22] px-4 py-2 text-sm font-semibold text-white shadow hover:bg-[#3d0516]">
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
                      p.status === 'published'
                        ? 'bg-emerald-100 text-emerald-800'
                        : p.status === 'archived'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-amber-100 text-amber-800'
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
                      Delete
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
              <button type="submit" className="rounded-xl bg-[#5b0a22] px-5 py-2 text-xs font-semibold text-white hover:bg-[#3d0516]">Save Changes</button>
            </div>
          </form>
        </div>
      )}

      {/* Confirm Delete / Archive Modal */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 text-slate-900 shadow-2xl">
            <h2 className="font-serif text-xl font-bold">Delete {confirmDelete.name}?</h2>
            <p className="mt-2 text-xs text-slate-600">
              <strong>Archive</strong> hides it from the store while keeping order history safe.{' '}
              <strong>Delete Permanently</strong> removes it from the database completely.
            </p>
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button type="button" onClick={() => setConfirmDelete(null)} className="rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold">
                Cancel
              </button>
              <button type="button" onClick={() => void deleteProduct(false)} className="rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-amber-700">
                Archive
              </button>
              <button type="button" onClick={() => void deleteProduct(true)} className="rounded-xl bg-rose-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-800">
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
