import { useEffect, useState } from 'react';
import { api } from '../services/api';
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

export default function AdminCustomers() {
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [search, setSearch] = useState('');

  useEffect(() => {
    api<{ customers: CustomerRow[] }>('/admin/customers')
      .then((r) => setCustomers(r.customers || []))
      .catch(() => undefined);
  }, []);

  const filtered = customers.filter((c) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q) || c.phone.includes(q);
  });

  function exportCsv() {
    const headers = ['Name', 'Email', 'Phone', 'Verified', 'Orders', 'Total Spent (INR)', 'Joined'];
    const rows = filtered.map((c) => [
      `"${c.name.replace(/"/g, '""')}"`,
      c.email,
      c.phone || '-',
      c.isVerified ? 'Yes' : 'No',
      String(c.totalOrders),
      String(c.totalSpent),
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
    <div className="mx-auto max-w-6xl space-y-6 text-slate-900">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="eyebrow">CUSTOMERS</span>
          <h1 className="font-serif text-3xl font-semibold">Registered Customers ({filtered.length})</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email, phone..."
            className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs outline-none focus:border-emerald-700"
          />
          <button
            type="button"
            onClick={exportCsv}
            className="rounded-xl bg-emerald-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-800"
          >
            Export CSV
          </button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="p-3.5">Customer</th>
              <th className="p-3.5">Phone</th>
              <th className="p-3.5">Orders</th>
              <th className="p-3.5">Total Spent</th>
              <th className="p-3.5">Status</th>
              <th className="p-3.5">Joined</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((c) => (
              <tr key={c._id} className="hover:bg-slate-50/70">
                <td className="p-3.5">
                  <p className="font-semibold">{c.name}</p>
                  <p className="text-xs text-slate-500">{c.email}</p>
                </td>
                <td className="p-3.5 text-xs">{c.phone || '—'}</td>
                <td className="p-3.5 font-semibold">{c.totalOrders}</td>
                <td className="p-3.5 font-bold text-emerald-900">{formatINR(c.totalSpent)}</td>
                <td className="p-3.5">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      c.isVerified ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {c.isVerified ? 'Verified' : 'Pending OTP'}
                  </span>
                </td>
                <td className="p-3.5 text-xs text-slate-500">{new Date(c.createdAt).toLocaleDateString('en-IN')}</td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="p-6 text-center text-sm text-slate-500">
                  No customers match your search.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
