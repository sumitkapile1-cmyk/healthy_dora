import { useEffect, useState } from 'react';
import { api } from '../services/api';
import { formatINR } from '../utils/helpers';

type OrderRow = {
  _id: string;
  orderNumber: string;
  total: number;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  createdAt: string;
  user?: { name: string; email: string };
};

const statuses = ['pending', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled'];

export default function AdminOrders() {
  const [orders, setOrders] = useState<OrderRow[]>([]);

  async function load() {
    const r = await api<{ orders: OrderRow[] }>('/admin/orders');
    setOrders(r.orders || []);
  }

  useEffect(() => {
    void load();
  }, []);

  async function updateStatus(id: string, status: string) {
    await api(`/admin/orders/${id}`, { method: 'PUT', body: { status } });
    await load();
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 text-slate-900">
      <div>
        <span className="eyebrow">FULFILLMENT</span>
        <h1 className="font-serif text-3xl font-semibold">Orders</h1>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="p-3.5">Order #</th>
              <th className="p-3.5">Customer</th>
              <th className="p-3.5">Payment</th>
              <th className="p-3.5">Total</th>
              <th className="p-3.5">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {orders.map((o) => (
              <tr key={o._id}>
                <td className="p-3.5 font-semibold">{o.orderNumber}</td>
                <td className="p-3.5">
                  {o.user?.name || 'Customer'}
                  <span className="block text-xs text-slate-500">{o.user?.email}</span>
                </td>
                <td className="p-3.5 uppercase">
                  {o.paymentMethod} ({o.paymentStatus})
                </td>
                <td className="p-3.5 font-bold">{formatINR(o.total)}</td>
                <td className="p-3.5">
                  <select
                    value={o.status}
                    onChange={(e) => updateStatus(o._id, e.target.value)}
                    className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold uppercase"
                  >
                    {statuses.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
