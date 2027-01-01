import { FormEvent, useEffect, useState } from 'react';
import { siteConfig } from '../config';
import { errorText } from '../context/Auth';
import { api, apiPeek } from '../services/api';
import { formatINR } from '../utils/helpers';

function compressCategoryImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        const max = 900;
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(String(reader.result));
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

type Cat = { _id: string; name: string; slug: string; description?: string; image?: string; productCount?: number };
type Prod = { _id: string; name: string; packSize?: string; stockQuantity: number; status: string; mainImage?: string };
type PayRow = {
  _id: string;
  orderNumber: string;
  total: number;
  paymentMethod: string;
  paymentStatus: string;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  createdAt: string;
  shippingAddress?: { fullName: string };
  user?: { name: string; email: string };
};
type CouponRow = { _id: string; code: string; type: 'percent' | 'flat'; value: number; minOrder: number; active: boolean; usedCount?: number };

export function AdminCategories() {
  const [cats, setCats] = useState<Cat[]>([]);
  const [editing, setEditing] = useState<Cat | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Cat | null>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ name: '', description: '', image: '' });

  async function load() {
    const res = await api<{ categories: Cat[] }>('/categories');
    setCats(res.categories || []);
  }
  useEffect(() => {
    void load();
  }, []);

  async function addCategory(e: FormEvent) {
    e.preventDefault();
    setError('');
    try {
      await api('/admin/categories', {
        method: 'POST',
        body: { name: form.name, description: form.description, image: form.image },
      });
      setForm({ name: '', description: '', image: '' });
      await load();
    } catch (err) {
      setError(errorText(err));
    }
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setError('');
    try {
      await api(`/admin/categories/${editing._id}`, {
        method: 'PUT',
        body: { name: editing.name, description: editing.description, image: editing.image },
      });
      setEditing(null);
      await load();
    } catch (err) {
      setError(errorText(err));
    }
  }

  async function removeCategory() {
    if (!confirmDelete) return;
    setError('');
    try {
      await api(`/admin/categories/${confirmDelete._id}`, { method: 'DELETE' });
      setConfirmDelete(null);
      await load();
    } catch (err) {
      setError(errorText(err));
      setConfirmDelete(null);
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <span className="eyebrow">CATEGORIES</span>
        <h1 className="font-serif text-3xl font-semibold">Category Management ({cats.length})</h1>
      </div>

      {/* Add Category Form with Drag & Drop / Browse Image */}
      <form onSubmit={addCategory} className="admin-card-3d grid gap-3 p-5 text-slate-900 sm:grid-cols-2">
        <h2 className="font-serif text-lg font-bold text-[#3d0516] sm:col-span-2">+ Add New Category</h2>
        <input
          required
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          placeholder="Category Name"
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
        />
        <input
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          placeholder="Short description (optional)"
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
              const dataUrl = await compressCategoryImage(file);
              setForm((f) => ({ ...f, image: dataUrl }));
            }
          }}
          className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-dashed p-3 transition sm:col-span-2 ${
            dragging ? 'border-[#5b0a22] bg-[#f4c9c7]/30' : 'border-slate-300 bg-slate-50/70'
          }`}
        >
          <div className="flex items-center gap-3">
            {form.image ? (
              <img src={form.image} alt="Category preview" className="h-12 w-20 rounded-xl border bg-white object-contain p-0.5" />
            ) : (
              <div className="grid h-12 w-20 place-items-center rounded-xl border bg-white text-[10px] text-slate-400">No Image</div>
            )}
            <div className="text-xs">
              <p className="font-semibold text-slate-800">Drag &amp; drop category banner here</p>
              <p className="text-slate-500">or click Browse Image</p>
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
                  const dataUrl = await compressCategoryImage(file);
                  setForm((f) => ({ ...f, image: dataUrl }));
                }
              }}
            />
          </label>
        </div>
        <div className="flex items-center justify-between gap-3 sm:col-span-2">
          <p className="text-xs text-rose-700">{error}</p>
          <button type="submit" className="rounded-xl bg-[#5b0a22] px-5 py-2 text-xs font-semibold text-white shadow hover:bg-[#3d0516]">
            + Add Category
          </button>
        </div>
      </form>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {cats.map((c) => (
          <div key={c._id} className="admin-card-3d overflow-hidden">
            <img
              src={c.image || '/images/categories/dehydrated-fruits.jpg'}
              alt={c.name}
              className="aspect-[16/10] w-full bg-[#fbf2f0] object-contain"
            />
            <div className="p-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-serif text-lg font-bold text-[#3d0516]">{c.name}</h2>
                <span className="shrink-0 rounded-full bg-[#f4c9c7]/60 px-2.5 py-0.5 text-xs font-bold text-[#5b0a22]">
                  {c.productCount ?? 0} items
                </span>
              </div>
              <p className="mt-1.5 text-xs opacity-70">{c.description}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setEditing({ ...c })}
                  className="rounded-xl bg-[#5b0a22] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#3d0516]"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(c)}
                  className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4" role="dialog" aria-modal="true">
          <form onSubmit={save} className="w-full max-w-md space-y-3 rounded-2xl bg-white p-6 text-slate-900 shadow-2xl">
            <h2 className="font-serif text-xl font-bold text-[#3d0516]">Edit {editing.name}</h2>
            <input
              required
              value={editing.name}
              onChange={(e) => setEditing({ ...editing, name: e.target.value })}
              placeholder="Category Name"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            <div className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-2.5">
              {editing.image ? (
                <img src={editing.image} alt="Preview" className="h-12 w-20 rounded-lg border bg-white object-contain p-0.5" />
              ) : (
                <div className="grid h-12 w-20 place-items-center rounded-lg border bg-white text-[10px] text-slate-400">No Image</div>
              )}
              <label className="cursor-pointer rounded-xl border border-[#5b0a22]/30 bg-white px-3 py-1.5 text-xs font-semibold text-[#5b0a22] hover:bg-[#fbf2f0]">
                Browse Image
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const dataUrl = await compressCategoryImage(file);
                      setEditing((prev) => (prev ? { ...prev, image: dataUrl } : prev));
                    }
                  }}
                />
              </label>
            </div>
            <input
              value={editing.image || ''}
              onChange={(e) => setEditing({ ...editing, image: e.target.value })}
              placeholder="or paste Image URL"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            <textarea
              rows={3}
              value={editing.description || ''}
              onChange={(e) => setEditing({ ...editing, description: e.target.value })}
              placeholder="Category description"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditing(null)} className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold">
                Cancel
              </button>
              <button type="submit" className="rounded-xl bg-[#5b0a22] px-4 py-2 text-xs font-semibold text-white hover:bg-[#3d0516]">
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}

      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 text-slate-900 shadow-2xl">
            <h2 className="font-serif text-xl font-bold text-[#3d0516]">Delete {confirmDelete.name}?</h2>
            <p className="mt-2 text-xs text-slate-600">
              {confirmDelete.productCount
                ? `This category currently has ${confirmDelete.productCount} product(s). Reassign or delete those products first before removing it.`
                : 'This will permanently remove the empty category from the store.'}
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setConfirmDelete(null)} className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold">
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void removeCategory()}
                className="rounded-xl bg-rose-700 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-800"
              >
                Delete Category
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function AdminInventory() {
  const cached = apiPeek<{ items: Prod[] }>('/admin/products');
  const [items, setItems] = useState<Prod[]>(() => cached?.items || []);
  const [loading, setLoading] = useState(!cached);
  const [filter, setFilter] = useState<'all' | 'low' | 'out'>('all');
  const [syncingIds, setSyncingIds] = useState<Record<string, boolean>>({});
  const [feedback, setFeedback] = useState<{ text: string; isError?: boolean } | null>(null);

  async function load(fresh = false) {
    try {
      const res = await api<{ items: Prod[] }>('/admin/products', { fresh });
      setItems(res.items || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load(false);
    const onLive = () => void load(true);
    window.addEventListener('dora-admin-live', onLive);
    return () => window.removeEventListener('dora-admin-live', onLive);
  }, []);

  function flash(text: string, isError = false) {
    setFeedback({ text, isError });
    window.setTimeout(() => {
      setFeedback((cur) => (cur?.text === text ? null : cur));
    }, 2200);
  }

  async function adjust(id: string, delta: number) {
    let previous = 0;
    let nextQty = 0;
    setItems((prev) =>
      prev.map((p) => {
        if (p._id !== id) return p;
        previous = p.stockQuantity;
        nextQty = Math.max(0, p.stockQuantity + delta);
        return { ...p, stockQuantity: nextQty };
      })
    );
    setSyncingIds((s) => ({ ...s, [id]: true }));
    try {
      const res = await api<{ product: Prod }>(`/admin/products/${id}/stock`, {
        method: 'PUT',
        body: { delta },
      });
      if (res?.product) {
        setItems((prev) =>
          prev.map((p) => (p._id === id ? { ...p, stockQuantity: res.product.stockQuantity } : p))
        );
      }
      flash(`Stock updated (${delta > 0 ? `+${delta}` : delta})`);
    } catch {
      // Roll back cleanly if request fails
      setItems((prev) => prev.map((p) => (p._id === id ? { ...p, stockQuantity: previous } : p)));
      flash('Could not update stock. Please try again.', true);
    } finally {
      setSyncingIds((s) => {
        const copy = { ...s };
        delete copy[id];
        return copy;
      });
    }
  }

  async function setExactStock(id: string, value: number) {
    if (!Number.isFinite(value) || value < 0) return;
    const stockQuantity = Math.trunc(value);
    let previous = 0;
    setItems((prev) =>
      prev.map((p) => {
        if (p._id !== id) return p;
        previous = p.stockQuantity;
        return { ...p, stockQuantity };
      })
    );
    setSyncingIds((s) => ({ ...s, [id]: true }));
    try {
      const res = await api<{ product: Prod }>(`/admin/products/${id}/stock`, {
        method: 'PUT',
        body: { stockQuantity },
      });
      if (res?.product) {
        setItems((prev) =>
          prev.map((p) => (p._id === id ? { ...p, stockQuantity: res.product.stockQuantity } : p))
        );
      }
      flash(`Stock set to ${stockQuantity} units`);
    } catch {
      setItems((prev) => prev.map((p) => (p._id === id ? { ...p, stockQuantity: previous } : p)));
      flash('Could not update stock. Please try again.', true);
    } finally {
      setSyncingIds((s) => {
        const copy = { ...s };
        delete copy[id];
        return copy;
      });
    }
  }

  const shown = items.filter((p) => {
    if (filter === 'low') return p.stockQuantity > 0 && p.stockQuantity <= 10;
    if (filter === 'out') return p.stockQuantity <= 0;
    return true;
  });

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="eyebrow">ATOMIC STOCK CONTROL</span>
          <h1 className="font-serif text-3xl font-semibold text-[#5B0A22]">Inventory Management</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {feedback && (
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                feedback.isError ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-800'
              }`}
            >
              {feedback.text}
            </span>
          )}
          {(['all', 'low', 'out'] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold uppercase transition ${
                filter === f ? 'bg-[#5B0A22] text-white' : 'border border-[#5B0A22]/25 bg-white text-[#5B0A22]'
              }`}
            >
              {f === 'all' ? `All (${items.length})` : f === 'low' ? 'Low Stock' : 'Out of Stock'}
            </button>
          ))}
        </div>
      </div>

      <div className="admin-card-3d overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#FBF2F0] text-xs uppercase text-[#5B0A22]/80">
            <tr>
              <th className="p-3.5">Product</th>
              <th className="p-3.5">Pack</th>
              <th className="p-3.5">Stock Level</th>
              <th className="p-3.5">Quick Adjust</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/10">
            {loading && items.length === 0 ? (
              <tr>
                <td colSpan={4} className="p-6 text-center text-xs text-slate-500">
                  Loading inventory...
                </td>
              </tr>
            ) : (
              shown.map((p) => {
                const isSyncing = Boolean(syncingIds[p._id]);
                return (
                  <tr key={p._id} className="hover:bg-[#FBF2F0]/45">
                    <td className="flex items-center gap-3 p-3.5 font-semibold">
                      <img src={p.mainImage} alt="" className="h-9 w-9 rounded bg-cream object-contain" />
                      <span>{p.name}</span>
                    </td>
                    <td className="p-3.5 text-xs">{p.packSize}</td>
                    <td className="p-3.5">
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded-full px-3 py-0.5 text-xs font-bold transition ${
                            p.stockQuantity <= 0
                              ? 'bg-rose-100 text-rose-800'
                              : p.stockQuantity <= 10
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {p.stockQuantity} units
                        </span>
                        {isSyncing && <span className="text-[10px] font-medium text-slate-400">saving…</span>}
                      </div>
                    </td>
                    <td className="p-3.5">
                      <div className="flex flex-wrap items-center gap-1.5 text-xs">
                        <button
                          type="button"
                          onClick={() => void adjust(p._id, -1)}
                          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 font-bold hover:bg-slate-100 active:scale-95 transition"
                        >
                          -1
                        </button>
                        <button
                          type="button"
                          onClick={() => void adjust(p._id, 1)}
                          className="rounded-lg border border-emerald-700/30 bg-emerald-50 px-2.5 py-1 font-bold text-emerald-800 hover:bg-emerald-100 active:scale-95 transition"
                        >
                          +1
                        </button>
                        <button
                          type="button"
                          onClick={() => void adjust(p._id, 5)}
                          className="rounded-lg bg-emerald-800 px-2.5 py-1 font-bold text-white hover:bg-emerald-700 active:scale-95 transition"
                        >
                          +5
                        </button>
                        <button
                          type="button"
                          onClick={() => void adjust(p._id, 20)}
                          className="rounded-lg bg-[#5B0A22] px-2.5 py-1 font-bold text-white hover:bg-[#3D0516] active:scale-95 transition"
                        >
                          +20
                        </button>
                        <input
                          type="number"
                          min="0"
                          aria-label={`Set exact stock for ${p.name}`}
                          defaultValue={p.stockQuantity}
                          key={`${p._id}-${p.stockQuantity}`}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              const val = Number((e.target as HTMLInputElement).value);
                              if (val !== p.stockQuantity) void setExactStock(p._id, val);
                            }
                          }}
                          onBlur={(e) => {
                            const val = Number(e.target.value);
                            if (Number.isFinite(val) && val !== p.stockQuantity) void setExactStock(p._id, val);
                          }}
                          className="ml-1 w-16 rounded-lg border border-slate-300 bg-white px-2 py-1 text-center text-xs font-semibold outline-none focus:border-[#5B0A22]"
                          title="Type exact stock & press Enter"
                        />
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminPayments() {
  const [rows, setRows] = useState<PayRow[]>([]);
  useEffect(() => {
    api<{ payments: PayRow[] }>('/admin/payments').then((r) => setRows(r.payments || [])).catch(() => undefined);
  }, []);
  const paidTotal = rows.filter((r) => r.paymentStatus === 'paid').reduce((s, r) => s + r.total, 0);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="eyebrow">RAZORPAY & COD LEDGER</span>
          <h1 className="font-serif text-3xl font-semibold">Payments ({rows.length})</h1>
        </div>
        <div className="admin-card-3d px-5 py-3 text-right">
          <p className="text-[11px] uppercase opacity-65">Collected Revenue</p>
          <p className="font-serif text-2xl font-bold text-emerald-700 dark:text-gold">{formatINR(paidTotal)}</p>
        </div>
      </div>

      <div className="admin-card-3d overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-black/5 text-xs uppercase opacity-70">
            <tr>
              <th className="p-3.5">Order #</th>
              <th className="p-3.5">Customer</th>
              <th className="p-3.5">Method</th>
              <th className="p-3.5">Status</th>
              <th className="p-3.5">Razorpay Ref</th>
              <th className="p-3.5">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/10">
            {rows.map((p) => (
              <tr key={p._id}>
                <td className="p-3.5 font-semibold">{p.orderNumber}</td>
                <td className="p-3.5 text-xs">{p.shippingAddress?.fullName || p.user?.name || 'Customer'}</td>
                <td className="p-3.5 text-xs font-bold uppercase">{p.paymentMethod}</td>
                <td className="p-3.5"><span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold uppercase text-emerald-800">{p.paymentStatus}</span></td>
                <td className="p-3.5 text-xs opacity-70">{p.razorpayPaymentId || p.razorpayOrderId || '—'}</td>
                <td className="p-3.5 font-bold">{formatINR(p.total)}</td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr><td colSpan={6} className="p-6 text-center text-xs opacity-65">No transactions recorded yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminCoupons() {
  const [coupons, setCoupons] = useState<CouponRow[]>([]);
  const [code, setCode] = useState('');
  const [value, setValue] = useState('10');
  const [minOrder, setMinOrder] = useState('499');

  async function load() {
    const r = await api<{ coupons: CouponRow[] }>('/admin/coupons');
    setCoupons(r.coupons || []);
  }
  useEffect(() => {
    void load();
  }, []);

  async function addCoupon(e: FormEvent) {
    e.preventDefault();
    await api('/admin/coupons', { method: 'POST', body: { code, type: 'percent', value: Number(value), minOrder: Number(minOrder) } });
    setCode('');
    await load();
  }

  async function toggle(id: string) {
    await api(`/admin/coupons/${id}/toggle`, { method: 'PUT' });
    await load();
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <span className="eyebrow">PROMOTIONS</span>
        <h1 className="font-serif text-3xl font-semibold">Coupons &amp; Discounts</h1>
      </div>

      <form onSubmit={addCoupon} className="admin-card-3d grid gap-3 p-5 text-slate-900 sm:grid-cols-4">
        <input required value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="Code (e.g. DORA15)" className="rounded-xl border border-slate-300 px-3 py-2 text-sm" />
        <input required type="number" value={value} onChange={(e) => setValue(e.target.value)} placeholder="Percent %" className="rounded-xl border border-slate-300 px-3 py-2 text-sm" />
        <input required type="number" value={minOrder} onChange={(e) => setMinOrder(e.target.value)} placeholder="Min Order ₹" className="rounded-xl border border-slate-300 px-3 py-2 text-sm" />
        <button type="submit" className="rounded-xl bg-[#08291d] px-4 py-2 text-sm font-semibold text-gold">+ Create Coupon</button>
      </form>

      <div className="grid gap-4 sm:grid-cols-2">
        {coupons.map((c) => (
          <div key={c._id} className="admin-card-3d flex items-center justify-between p-5">
            <div>
              <p className="font-serif text-xl font-bold text-emerald-800 dark:text-gold">{c.code}</p>
              <p className="text-xs opacity-70">{c.type === 'percent' ? `${c.value}% OFF` : `${formatINR(c.value)} OFF`} · Min {formatINR(c.minOrder)}</p>
            </div>
            <button type="button" onClick={() => void toggle(c._id)} className={`rounded-full px-4 py-1.5 text-xs font-bold ${c.active ? 'bg-emerald-700 text-white' : 'bg-stone-300 text-slate-700'}`}>
              {c.active ? 'Active' : 'Paused'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminAnalytics() {
  const [data, setData] = useState<{ dailySales: { _id: string; revenue: number; orders: number }[]; categorySales: { _id: string; revenue: number; units: number }[]; paymentBreakdown: { _id: string; count: number; amount: number }[] } | null>(null);
  useEffect(() => {
    api<typeof data>('/admin/stats').then(setData).catch(() => undefined);
  }, []);

  function downloadCsv() {
    if (!data) return;
    const rows = [
      ['Report Section', 'Label', 'Orders/Units', 'Revenue (INR)'],
      ...data.dailySales.map((d) => ['Daily Sales', d._id, String(d.orders), String(d.revenue)]),
      ...data.categorySales.map((c) => ['Category Sales', c._id, String(c.units), String(c.revenue)]),
      ...data.paymentBreakdown.map((p) => ['Payment Method', p._id, String(p.count), String(p.amount)]),
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `healthy-dora-analytics-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="eyebrow">BUSINESS INTELLIGENCE</span>
          <h1 className="font-serif text-3xl font-semibold">Analytics &amp; Reports</h1>
        </div>
        <button type="button" onClick={downloadCsv} className="rounded-xl bg-[#08291d] px-4 py-2 text-xs font-semibold text-gold">
          Download Full CSV Report
        </button>
      </div>
      {data && (
        <div className="grid gap-6 md:grid-cols-2">
          <div className="admin-card-3d p-6">
            <h2 className="font-serif text-xl font-semibold">Payment Method Analytics</h2>
            <div className="mt-4 space-y-3 text-sm">
              {data.paymentBreakdown.map((p) => (
                <div key={p._id} className="flex items-center justify-between border-b border-black/10 pb-2">
                  <span className="font-bold uppercase">{p._id}</span>
                  <span>{p.count} orders · <strong>{formatINR(p.amount)}</strong></span>
                </div>
              ))}
              {data.paymentBreakdown.length === 0 && <p className="text-xs opacity-65">No completed payments yet.</p>}
            </div>
          </div>
          <div className="admin-card-3d p-6">
            <h2 className="font-serif text-xl font-semibold">Category Performance</h2>
            <div className="mt-4 space-y-3 text-sm">
              {data.categorySales.map((c) => (
                <div key={c._id} className="flex items-center justify-between border-b border-black/10 pb-2">
                  <span className="font-semibold">{c._id}</span>
                  <span>{c.units} units · <strong>{formatINR(c.revenue)}</strong></span>
                </div>
              ))}
              {data.categorySales.length === 0 && <p className="text-xs opacity-65">No category sales recorded yet.</p>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function AdminWebsite() {
  const [form, setForm] = useState({
    announcement: siteConfig.announcement,
    heroTitle: 'DORA Naturals',
    heroSubtitle: 'Dehydrated Fruits, Vegetables & Superfood Powders',
    promoBannerTitle: '',
    promoBannerImage: '',
    promoBannerLink: '/categories',
    promoVideoUrl: '',
    instagramUrl: '',
    whatsappUrl: '',
  });
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    api<{ content: typeof form }>('/site-content')
      .then((r) => {
        if (r.content) setForm((prev) => ({ ...prev, ...r.content }));
      })
      .catch(() => undefined);
  }, []);

  async function publish(e: FormEvent) {
    e.preventDefault();
    setSaved(false);
    await api('/admin/site-content', { method: 'PUT', body: form });
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <span className="eyebrow">STOREFRONT &amp; ADS CMS</span>
        <h1 className="font-serif text-3xl font-semibold">Website &amp; Banner Management</h1>
      </div>
      <form onSubmit={publish} className="admin-card-3d grid gap-4 p-6 text-slate-900 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="text-xs font-bold uppercase text-slate-600">Announcement Bar Text</label>
          <input value={form.announcement} onChange={(e) => setForm({ ...form, announcement: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="text-xs font-bold uppercase text-slate-600">Hero Heading</label>
          <input value={form.heroTitle} onChange={(e) => setForm({ ...form, heroTitle: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="text-xs font-bold uppercase text-slate-600">Hero Subtitle</label>
          <input value={form.heroSubtitle} onChange={(e) => setForm({ ...form, heroSubtitle: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="text-xs font-bold uppercase text-slate-600">Promotional Banner Title</label>
          <input value={form.promoBannerTitle} onChange={(e) => setForm({ ...form, promoBannerTitle: e.target.value })} placeholder="Optional festive banner" className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="text-xs font-bold uppercase text-slate-600">Image Ad URL</label>
          <input value={form.promoBannerImage} onChange={(e) => setForm({ ...form, promoBannerImage: e.target.value })} placeholder="https://... or /images/..." className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="text-xs font-bold uppercase text-slate-600">Video Ad URL (MP4/Embed)</label>
          <input value={form.promoVideoUrl} onChange={(e) => setForm({ ...form, promoVideoUrl: e.target.value })} placeholder="https://..." className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="text-xs font-bold uppercase text-slate-600">WhatsApp Official URL</label>
          <input value={form.whatsappUrl} onChange={(e) => setForm({ ...form, whatsappUrl: e.target.value })} placeholder="https://wa.me/91..." className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
        </div>
        <div className="sm:col-span-2 flex items-center justify-between pt-2">
          <span className="text-xs font-semibold text-emerald-700">{saved ? '✓ Published to MongoDB Atlas' : ''}</span>
          <button type="submit" className="rounded-xl bg-[#08291d] px-6 py-2.5 text-xs font-semibold text-gold hover:bg-[#061b13]">
            Publish Website Changes
          </button>
        </div>
      </form>
    </div>
  );
}

export function AdminSettings() {
  const [logs, setLogs] = useState<{ _id: string; action: string; adminEmail: string; summary: string; createdAt: string }[]>([]);
  useEffect(() => {
    api<{ logs: typeof logs }>('/admin/activity-logs').then((r) => setLogs(r.logs || [])).catch(() => undefined);
  }, []);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <span className="eyebrow">SYSTEM, SECURITY &amp; AUDIT LOG</span>
        <h1 className="font-serif text-3xl font-semibold">Settings &amp; Admin Activity Log</h1>
      </div>
      <div className="admin-card-3d space-y-3 p-6 text-sm">
        <p><strong>Database:</strong> MongoDB Atlas (<code>healthy_dora</code>)</p>
        <p><strong>Authentication:</strong> HttpOnly JWT Session + Email OTP Verification (Resend)</p>
        <p><strong>Owner-Only Guard:</strong> Server-side <code>requireAuth + requireAdmin</code> (<code>OWNER_ADMIN_EMAIL</code>) enforced on all <code>/api/admin/*</code> routes</p>
        <p><strong>Payment Gateway:</strong> Cash on Delivery (Active) · Razorpay (configure <code>RAZORPAY_KEY_ID</code> &amp; <code>RAZORPAY_KEY_SECRET</code> in Vercel when ready)</p>
      </div>

      <div className="admin-card-3d p-6">
        <h2 className="font-serif text-xl font-semibold">Admin Activity Audit Log ({logs.length})</h2>
        {logs.length === 0 ? (
          <p className="mt-3 text-xs opacity-65">No admin actions recorded yet.</p>
        ) : (
          <div className="mt-4 divide-y divide-black/10 text-xs">
            {logs.slice(0, 25).map((l) => (
              <div key={l._id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <div>
                  <span className="rounded bg-gold/20 px-2 py-0.5 font-bold uppercase text-forest dark:text-gold">{l.action}</span>
                  <span className="ml-2 font-medium">{l.summary}</span>
                </div>
                <span className="opacity-65">{new Date(l.createdAt).toLocaleString('en-IN')}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
