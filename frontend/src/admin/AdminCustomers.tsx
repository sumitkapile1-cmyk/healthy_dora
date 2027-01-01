import { useEffect, useState } from 'react';
import { api, apiPeek } from '../services/api';
import { formatINR } from '../utils/helpers';

type CustomerRow = {
  _id: string;
  name: string;
  email: string;
  phone: string;
  isVerified: boolean;
  createdAt: string;
  totalOrders: number;
  totalSpent: number;
  lastOrderAt: string | null;
};

type CustomerDetail = {
  customer: CustomerRow;
  orders: { _id: string; orderNumber: string; total: number; status: string; paymentStatus: string; createdAt: string; items: { name: string; quantity: number }[] }[];
  addresses: { _id: string; label: string; fullName: string; phone: string; line1: string; city: string; state: string; pincode: string }[];
};

export default function AdminCustomers() {
  const [customers, setCustomers] = useState<CustomerRow[]>(() => apiPeek<{ customers: CustomerRow[] }>('/admin/customers')?.customers || []);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'recent' | 'spent' | 'orders'>('recent');
  const [detail, setDetail] = useState<CustomerDetail | null>(null);

  async function load() {
    const r = await api<{ customers: CustomerRow[] }>('/admin/customers');
    setCustomers(r.customers || []);
  }

  useEffect(() => {
    void load().catch(() => undefined);
    const onLive = () => void load().catch(() => undefined);
    window.addEventListener('dora-admin-live', onLive);
    return () => window.removeEventListener('dora-admin-live', onLive);
  }, []);

  async function openProfile(id: string) {
    const res = await api<CustomerDetail>(`/admin/customers/${id}`);
    setDetail(res);
  }

  const filtered = customers
    .filter((c) => {
      const q = search.trim().toLowerCase();
      if (!q) return true;
      return c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q) || c.phone.includes(q);
    })
    .sort((a, b) => {
      if (sortBy === 'spent') return b.totalSpent - a.totalSpent;
      if (sortBy === 'orders') return b.totalOrders - a.totalOrders;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

  function exportCsv() {
    const headers = ['Name', 'Email', 'Phone', 'Verified', 'Orders', 'Total Spent (INR)', 'Last Order', 'Joined'];
    const rows = filtered.map((c) => [
      `"${c.name.replace(/"/g, '""')}"`,
      c.email,
      c.phone || '-',
      c.isVerified ? 'Verified' : 'Pending',
      String(c.totalOrders),
      String(c.totalSpent),
      c.lastOrderAt ? new Date(c.lastOrderAt).toLocaleDateString('en-IN') : '-',
      new Date(c.createdAt).toLocaleDateString('en-IN'),
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `healthy-dora-customers-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="eyebrow">CUSTOMER INTELLIGENCE</span>
          <h1 className="font-serif text-3xl font-semibold">Customers ({filtered.length})</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email, phone..."
            className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-900 outline-none focus:border-emerald-700"
          />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'recent' | 'spent' | 'orders')}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900"
          >
            <option value="recent">Newest First</option>
            <option value="spent">Highest Spending</option>
            <option value="orders">Most Orders</option>
          </select>
          <button
            type="button"
            onClick={exportCsv}
            className="rounded-xl bg-[#08291d] px-4 py-2 text-xs font-semibold text-gold hover:bg-[#061b13]"
          >
            Export CSV
          </button>
        </div>
      </div>

      <div className="admin-card-3d overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-black/5 text-xs uppercase opacity-70">
            <tr>
              <th className="p-3.5">Customer</th>
              <th className="p-3.5">Phone</th>
              <th className="p-3.5">Orders</th>
              <th className="p-3.5">Total Spent</th>
              <th className="p-3.5">Status</th>
              <th className="p-3.5">Profile</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/10">
            {filtered.map((c) => (
              <tr key={c._id} className="hover:bg-black/5">
                <td className="p-3.5">
                  <p className="font-semibold">{c.name}</p>
                  <p className="text-xs opacity-65">{c.email}</p>
                </td>
                <td className="p-3.5 text-xs">{c.phone || '—'}</td>
                <td className="p-3.5 font-semibold">{c.totalOrders}</td>
                <td className="p-3.5 font-bold text-emerald-700 dark:text-gold">{formatINR(c.totalSpent)}</td>
                <td className="p-3.5">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      c.isVerified ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {c.isVerified ? 'Verified' : 'Pending OTP'}
                  </span>
                </td>
                <td className="p-3.5">
                  <button
                    type="button"
                    onClick={() => void openProfile(c._id)}
                    className="rounded-lg border border-gold/50 px-3 py-1 text-xs font-semibold hover:bg-gold/15"
                  >
                    View Profile
                  </button>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="p-6 text-center text-sm opacity-65">
                  No customers found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {detail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4" role="dialog" aria-modal="true">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 text-slate-900 shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-200 pb-4">
              <div>
                <p className="text-xs font-bold uppercase text-emerald-800">Customer 360° Profile</p>
                <h2 className="font-serif text-2xl font-bold">{detail.customer.name}</h2>
                <p className="text-xs text-slate-500">{detail.customer.email} · {detail.customer.phone || 'No phone'}</p>
              </div>
              <button type="button" onClick={() => setDetail(null)} className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white">
                Close
              </button>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-3 text-center text-xs">
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-slate-500">Orders</p>
                <p className="mt-1 text-lg font-bold">{detail.customer.totalOrders}</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-slate-500">Total Spend</p>
                <p className="mt-1 text-lg font-bold text-emerald-800">{formatINR(detail.customer.totalSpent)}</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-slate-500">Account</p>
                <p className="mt-1 text-sm font-bold">{detail.customer.isVerified ? 'Verified ✓' : 'Pending'}</p>
              </div>
            </div>

            <div className="mt-5">
              <h3 className="text-xs font-bold uppercase text-slate-500">Saved Addresses ({detail.addresses.length})</h3>
              {detail.addresses.length === 0 ? (
                <p className="mt-2 text-xs text-slate-500">No saved addresses.</p>
              ) : (
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  {detail.addresses.map((a) => (
                    <div key={a._id} className="rounded-xl border border-slate-200 p-3 text-xs">
                      <p className="font-semibold">{a.fullName} ({a.label})</p>
                      <p className="text-slate-600">{a.line1}, {a.city}, {a.state} – {a.pincode}</p>
                      <p className="text-slate-500">{a.phone}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-5">
              <h3 className="text-xs font-bold uppercase text-slate-500">Order History ({detail.orders.length})</h3>
              {detail.orders.length === 0 ? (
                <p className="mt-2 text-xs text-slate-500">No orders placed yet.</p>
              ) : (
                <div className="mt-2 divide-y divide-slate-100 rounded-xl border border-slate-200 text-xs">
                  {detail.orders.map((o) => (
                    <div key={o._id} className="flex items-center justify-between p-3">
                      <div>
                        <p className="font-bold">{o.orderNumber}</p>
                        <p className="text-slate-500">{new Date(o.createdAt).toLocaleString('en-IN')} · {o.items?.length || 0} item(s)</p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold">{formatINR(o.total)}</p>
                        <span className="uppercase text-emerald-700 font-semibold">{o.status}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
