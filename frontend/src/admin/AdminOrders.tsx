import { useEffect, useState } from 'react';
import { api } from '../services/api';
import { formatINR } from '../utils/helpers';

type OrderItem = {
  name: string;
  packSize: string;
  image?: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
};

type OrderRow = {
  _id: string;
  orderNumber: string;
  items: OrderItem[];
  shippingAddress: {
    fullName: string;
    phone: string;
    line1: string;
    line2?: string;
    city: string;
    state: string;
    pincode: string;
  };
  subtotal: number;
  discount: number;
  shippingFee: number;
  total: number;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  courierName?: string;
  trackingNumber?: string;
  trackingUrl?: string;
  adminNote?: string;
  createdAt: string;
  user?: { name: string; email: string; phone?: string };
};

const statuses = ['pending', 'confirmed', 'processing', 'packed', 'shipped', 'out_for_delivery', 'delivered', 'cancelled', 'returned'];
const paymentStatuses = ['pending', 'paid', 'failed', 'refunded'];

export default function AdminOrders() {
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<OrderRow | null>(null);
  const [courierName, setCourierName] = useState('');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [adminNote, setAdminNote] = useState('');

  async function load() {
    const params = new URLSearchParams();
    if (statusFilter) params.set('status', statusFilter);
    if (search.trim()) params.set('search', search.trim());
    const r = await api<{ orders: OrderRow[] }>(`/admin/orders?${params.toString()}`);
    setOrders(r.orders || []);
  }

  useEffect(() => {
    void load();
    const onLive = () => void load();
    window.addEventListener('dora-admin-live', onLive);
    return () => window.removeEventListener('dora-admin-live', onLive);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  async function updateOrder(id: string, body: Record<string, string>) {
    await api(`/admin/orders/${id}`, { method: 'PUT', body });
    await load();
    if (selected && selected._id === id) {
      setSelected((prev) => (prev ? { ...prev, ...body } : null));
    }
  }

  function openDetail(o: OrderRow) {
    setSelected(o);
    setCourierName(o.courierName || '');
    setTrackingNumber(o.trackingNumber || '');
    setAdminNote(o.adminNote || '');
  }

  function exportCsv() {
    const headers = ['Order #', 'Date', 'Customer', 'Phone', 'City', 'State', 'PIN', 'Payment', 'Payment Status', 'Order Status', 'Total (INR)'];
    const rows = orders.map((o) => [
      o.orderNumber,
      new Date(o.createdAt).toLocaleString('en-IN'),
      `"${(o.shippingAddress?.fullName || o.user?.name || '').replace(/"/g, '""')}"`,
      o.shippingAddress?.phone || o.user?.phone || '-',
      o.shippingAddress?.city || '-',
      o.shippingAddress?.state || '-',
      o.shippingAddress?.pincode || '-',
      o.paymentMethod,
      o.paymentStatus,
      o.status,
      String(o.total),
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `healthy-dora-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 text-slate-900">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="eyebrow">FULFILLMENT</span>
          <h1 className="font-serif text-3xl font-semibold">Orders ({orders.length})</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && void load()}
            placeholder="Order #, customer, phone, city..."
            className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs outline-none focus:border-emerald-700"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold uppercase"
          >
            <option value="">All Statuses</option>
            {statuses.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => void load()}
            className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold hover:bg-slate-50"
          >
            Search
          </button>
          <button
            type="button"
            onClick={exportCsv}
            className="rounded-xl bg-emerald-900 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
          >
            Export CSV
          </button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="p-3.5">Order #</th>
              <th className="p-3.5">Customer</th>
              <th className="p-3.5">Payment</th>
              <th className="p-3.5">Total</th>
              <th className="p-3.5">Status</th>
              <th className="p-3.5">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {orders.map((o) => (
              <tr key={o._id} className="hover:bg-slate-50/70">
                <td className="p-3.5">
                  <p className="font-semibold">{o.orderNumber}</p>
                  <p className="text-[11px] text-slate-500">{new Date(o.createdAt).toLocaleString('en-IN')}</p>
                </td>
                <td className="p-3.5">
                  <p className="font-medium">{o.shippingAddress?.fullName || o.user?.name || 'Customer'}</p>
                  <span className="block text-xs text-slate-500">
                    {o.user?.email} · {o.shippingAddress?.phone || o.user?.phone}
                  </span>
                </td>
                <td className="p-3.5">
                  <span className="text-xs font-semibold uppercase">{o.paymentMethod}</span>
                  <select
                    value={o.paymentStatus}
                    onChange={(e) => void updateOrder(o._id, { paymentStatus: e.target.value })}
                    className="mt-1 block rounded-lg border border-slate-300 px-2 py-0.5 text-[11px] font-semibold uppercase"
                  >
                    {paymentStatuses.map((ps) => (
                      <option key={ps} value={ps}>
                        {ps}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="p-3.5 font-bold">{formatINR(o.total)}</td>
                <td className="p-3.5">
                  <select
                    value={o.status}
                    onChange={(e) => void updateOrder(o._id, { status: e.target.value })}
                    className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold uppercase"
                  >
                    {statuses.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="p-3.5">
                  <button
                    type="button"
                    onClick={() => openDetail(o)}
                    className="rounded-lg border border-emerald-800/30 px-3 py-1 text-xs font-semibold text-emerald-900 hover:bg-emerald-50"
                  >
                    Details / Invoice
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 text-slate-900 shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-200 pb-4">
              <div>
                <p className="text-xs font-semibold uppercase text-emerald-800">Healthy DORA Order Invoice</p>
                <h2 className="font-serif text-2xl font-bold">{selected.orderNumber}</h2>
                <p className="text-xs text-slate-500">{new Date(selected.createdAt).toLocaleString('en-IN')}</p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold hover:bg-slate-50"
                >
                  Print Invoice
                </button>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white"
                >
                  Close
                </button>
              </div>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2 text-xs">
              <div className="rounded-xl bg-slate-50 p-3.5">
                <p className="font-bold uppercase text-slate-500">Customer &amp; Shipping</p>
                <p className="mt-1 font-semibold">{selected.shippingAddress?.fullName}</p>
                <p>{selected.shippingAddress?.phone}</p>
                <p>{selected.user?.email}</p>
                <p className="mt-1 text-slate-600">
                  {selected.shippingAddress?.line1} {selected.shippingAddress?.line2}, {selected.shippingAddress?.city},{' '}
                  {selected.shippingAddress?.state} – {selected.shippingAddress?.pincode}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3.5">
                <p className="font-bold uppercase text-slate-500">Payment Details</p>
                <p className="mt-1 uppercase font-semibold">
                  {selected.paymentMethod} · {selected.paymentStatus}
                </p>
                {selected.razorpayOrderId && <p className="mt-1">RZP Order: {selected.razorpayOrderId}</p>}
                {selected.razorpayPaymentId && <p>RZP Payment: {selected.razorpayPaymentId}</p>}
                <p className="mt-2">
                  Subtotal: {formatINR(selected.subtotal)} | Discount: -{formatINR(selected.discount)} | Shipping:{' '}
                  {formatINR(selected.shippingFee)}
                </p>
                <p className="mt-1 text-sm font-bold text-emerald-900">Grand Total: {formatINR(selected.total)}</p>
              </div>
            </div>

            <div className="mt-4">
              <p className="text-xs font-bold uppercase text-slate-500">Items</p>
              <div className="mt-2 divide-y divide-slate-100 rounded-xl border border-slate-200">
                {selected.items?.map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between p-3 text-xs">
                    <div className="flex items-center gap-3">
                      {item.image && <img src={item.image} alt={item.name} className="h-10 w-10 rounded object-contain bg-slate-50" />}
                      <div>
                        <p className="font-semibold">{item.name}</p>
                        <p className="text-slate-500">
                          {item.packSize} × {item.quantity} ({formatINR(item.unitPrice)} each)
                        </p>
                      </div>
                    </div>
                    <p className="font-bold">{formatINR(item.lineTotal)}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2 text-xs border-t border-slate-200 pt-4">
              <div>
                <label className="font-semibold text-slate-600">Courier Name</label>
                <input
                  value={courierName}
                  onChange={(e) => setCourierName(e.target.value)}
                  placeholder="e.g. Delhivery / Shiprocket"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-600">Tracking / AWB Number</label>
                <input
                  value={trackingNumber}
                  onChange={(e) => setTrackingNumber(e.target.value)}
                  placeholder="Enter tracking number"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="font-semibold text-slate-600">Internal Admin Note</label>
                <input
                  value={adminNote}
                  onChange={(e) => setAdminNote(e.target.value)}
                  placeholder="Internal fulfillment notes..."
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </div>
              <div className="sm:col-span-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => void updateOrder(selected._id, { courierName, trackingNumber, adminNote })}
                  className="rounded-xl bg-emerald-900 px-5 py-2 font-semibold text-white hover:bg-emerald-800"
                >
                  Save Tracking &amp; Notes
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
