import { useEffect, useState } from 'react';
import { api, apiPeek } from '../services/api';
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
  dispatchDate?: string;
  expectedDeliveryDate?: string;
  postOfficeName?: string;
  parcelWeight?: string;
  postageCost?: number;
  receiptNumber?: string;
  adminNote?: string;
  createdAt: string;
  user?: { name: string; email: string; phone?: string };
};

const statuses = ['pending', 'confirmed', 'processing', 'packed', 'shipped', 'out_for_delivery', 'delivered', 'cancelled', 'returned'];
const paymentStatuses = ['pending', 'paid', 'failed', 'refunded'];

const POST_PRESETS = [
  { label: 'India Post (Speed Post)', url: 'https://www.indiapost.gov.in/_layouts/15/dop.portal.tracking/trackconsignment.aspx' },
  { label: 'India Post (Registered Parcel)', url: 'https://www.indiapost.gov.in/_layouts/15/dop.portal.tracking/trackconsignment.aspx' },
  { label: 'India Post (Business Parcel)', url: 'https://www.indiapost.gov.in/_layouts/15/dop.portal.tracking/trackconsignment.aspx' },
  { label: 'DTDC', url: 'https://www.dtdc.in/tracking.asp' },
  { label: 'Delhivery', url: 'https://www.delhivery.com/tracking' },
  { label: 'Blue Dart', url: 'https://www.bluedart.com/tracking' },
  { label: 'Shiprocket', url: 'https://shiprocket.co/tracking' },
];

function paymentBadgeClasses(ps: string) {
  if (ps === 'paid') return 'bg-emerald-100 text-emerald-800 border-emerald-200';
  if (ps === 'failed') return 'bg-rose-100 text-rose-800 border-rose-200';
  if (ps === 'refunded') return 'bg-slate-200 text-slate-700 border-slate-300';
  return 'bg-amber-100 text-amber-800 border-amber-200';
}

export default function AdminOrders() {
  const [orders, setOrders] = useState<OrderRow[]>(() => apiPeek<{ orders: OrderRow[] }>('/admin/orders?')?.orders || []);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<OrderRow | null>(null);
  const [courierName, setCourierName] = useState('');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [trackingUrl, setTrackingUrl] = useState('');
  const [dispatchDate, setDispatchDate] = useState('');
  const [expectedDeliveryDate, setExpectedDeliveryDate] = useState('');
  const [postOfficeName, setPostOfficeName] = useState('');
  const [parcelWeight, setParcelWeight] = useState('');
  const [postageCost, setPostageCost] = useState('');
  const [receiptNumber, setReceiptNumber] = useState('');
  const [adminNote, setAdminNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');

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

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  }

  async function updateOrder(id: string, body: Record<string, unknown>, message?: string) {
    setSaving(true);
    try {
      const res = await api<{ order: OrderRow }>(`/admin/orders/${id}`, { method: 'PUT', body });
      await load();
      if (selected && selected._id === id) {
        setSelected((prev) => (prev ? { ...prev, ...res.order, user: prev.user } : null));
      }
      if (message) showToast(message);
    } finally {
      setSaving(false);
    }
  }

  function openDetail(o: OrderRow) {
    setSelected(o);
    setCourierName(o.courierName || 'India Post (Speed Post)');
    setTrackingNumber(o.trackingNumber || '');
    setTrackingUrl(
      o.trackingUrl ||
        (/post|speed/i.test(o.courierName || 'India Post (Speed Post)')
          ? 'https://www.indiapost.gov.in/_layouts/15/dop.portal.tracking/trackconsignment.aspx'
          : '')
    );
    setDispatchDate(o.dispatchDate || new Date().toISOString().slice(0, 10));
    setExpectedDeliveryDate(o.expectedDeliveryDate || '');
    setPostOfficeName(o.postOfficeName || '');
    setParcelWeight(o.parcelWeight || '');
    setPostageCost(o.postageCost !== undefined ? String(o.postageCost) : '');
    setReceiptNumber(o.receiptNumber || '');
    setAdminNote(o.adminNote || '');
  }

  function applyPreset(label: string) {
    setCourierName(label);
    const match = POST_PRESETS.find((p) => p.label === label);
    if (match) setTrackingUrl(match.url);
  }

  function saveDispatch(markShipped: boolean) {
    if (!selected) return;
    const payload: Record<string, unknown> = {
      courierName,
      trackingNumber,
      trackingUrl,
      dispatchDate,
      expectedDeliveryDate,
      postOfficeName,
      parcelWeight,
      postageCost: postageCost.trim() ? Number(postageCost) : undefined,
      receiptNumber,
      adminNote,
    };
    if (markShipped) payload.status = 'shipped';
    void updateOrder(
      selected._id,
      payload,
      markShipped ? 'Post / dispatch details saved & marked Shipped!' : 'Post / dispatch details saved!'
    );
  }

  function exportCsv() {
    const headers = [
      'Order #',
      'Date',
      'Customer',
      'Phone',
      'City',
      'State',
      'PIN',
      'Payment',
      'Payment Status',
      'Order Status',
      'Courier / Post',
      'Tracking / Consignment #',
      'Dispatch Date',
      'Post Office / Branch',
      'Parcel Weight',
      'Postage Cost (INR)',
      'Receipt #',
      'Total (INR)',
    ];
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
      `"${(o.courierName || '').replace(/"/g, '""')}"`,
      o.trackingNumber || '-',
      o.dispatchDate || '-',
      `"${(o.postOfficeName || '').replace(/"/g, '""')}"`,
      o.parcelWeight || '-',
      o.postageCost !== undefined ? String(o.postageCost) : '-',
      o.receiptNumber || '-',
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
          <span className="eyebrow">FULFILLMENT &amp; INDIA POST</span>
          <h1 className="font-serif text-3xl font-semibold text-[#5B0A22]">Orders ({orders.length})</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && void load()}
            placeholder="Order #, customer, phone, city..."
            className="rounded-xl border border-[#5B0A22]/20 bg-white px-3.5 py-2 text-xs outline-none focus:border-[#5B0A22]"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-[#5B0A22]/20 bg-white px-3 py-2 text-xs font-semibold uppercase"
          >
            <option value="">All Statuses</option>
            {statuses.map((s) => (
              <option key={s} value={s}>
                {s.replace(/_/g, ' ')}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => void load()}
            className="rounded-xl border border-[#5B0A22]/20 bg-white px-3.5 py-2 text-xs font-semibold hover:bg-[#FBF2F0]"
          >
            Search
          </button>
          <button
            type="button"
            onClick={exportCsv}
            className="rounded-xl bg-[#5B0A22] px-4 py-2 text-xs font-semibold text-white hover:bg-[#3D0516]"
          >
            Export CSV
          </button>
        </div>
      </div>

      {toast && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800">
          {toast}
        </div>
      )}

      <div className="overflow-x-auto rounded-2xl border border-[#5B0A22]/15 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#FBF2F0] text-xs uppercase text-[#5B0A22]/80">
            <tr>
              <th className="p-3.5">Order #</th>
              <th className="p-3.5">Customer</th>
              <th className="p-3.5">Payment</th>
              <th className="p-3.5">Dispatch / Post</th>
              <th className="p-3.5">Total</th>
              <th className="p-3.5">Status</th>
              <th className="p-3.5">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {orders.map((o) => (
              <tr key={o._id} className="hover:bg-[#FBF2F0]/45">
                <td className="p-3.5">
                  <p className="font-semibold text-[#5B0A22]">{o.orderNumber}</p>
                  <p className="text-[11px] text-slate-500">{new Date(o.createdAt).toLocaleString('en-IN')}</p>
                </td>
                <td className="p-3.5">
                  <p className="font-medium">{o.shippingAddress?.fullName || o.user?.name || 'Customer'}</p>
                  <span className="block text-xs text-slate-500">
                    {o.user?.email} · {o.shippingAddress?.phone || o.user?.phone}
                  </span>
                </td>
                <td className="p-3.5">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] font-bold uppercase text-slate-600">{o.paymentMethod}</span>
                    <span
                      className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${paymentBadgeClasses(
                        o.paymentStatus
                      )}`}
                    >
                      {o.paymentStatus}
                    </span>
                  </div>
                  <select
                    value={o.paymentStatus}
                    onChange={(e) => void updateOrder(o._id, { paymentStatus: e.target.value }, 'Payment status updated')}
                    className="mt-1 block rounded-lg border border-slate-300 px-2 py-0.5 text-[11px] font-semibold uppercase"
                  >
                    {paymentStatuses.map((ps) => (
                      <option key={ps} value={ps}>
                        {ps}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="p-3.5 text-xs">
                  {o.trackingNumber ? (
                    <div>
                      <p className="font-semibold text-[#5B0A22]">{o.courierName || 'India Post'}</p>
                      <p className="font-mono text-[11px] text-slate-600">{o.trackingNumber}</p>
                    </div>
                  ) : (
                    <span className="text-[11px] text-slate-400">Not dispatched</span>
                  )}
                </td>
                <td className="p-3.5 font-bold">{formatINR(o.total)}</td>
                <td className="p-3.5">
                  <select
                    value={o.status}
                    onChange={(e) => {
                      const next = e.target.value;
                      const msg =
                        next === 'delivered' && o.paymentStatus === 'pending'
                          ? 'Order marked Delivered & Payment auto-marked PAID'
                          : 'Order status updated';
                      void updateOrder(o._id, { status: next }, msg);
                    }}
                    className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold uppercase"
                  >
                    {statuses.map((s) => (
                      <option key={s} value={s}>
                        {s.replace(/_/g, ' ')}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="p-3.5">
                  <button
                    type="button"
                    onClick={() => openDetail(o)}
                    className="rounded-lg border border-[#5B0A22]/30 bg-[#FBF2F0] px-3 py-1.5 text-xs font-semibold text-[#5B0A22] hover:bg-[#5B0A22] hover:text-white transition"
                  >
                    Post Details / Invoice
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true">
          <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-6 text-slate-900 shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-200 pb-4">
              <div>
                <p className="text-xs font-semibold uppercase text-[#5B0A22]">Healthy DORA Order Invoice &amp; Dispatch</p>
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
                  className="rounded-lg bg-[#5B0A22] px-3 py-1.5 text-xs font-semibold text-white"
                >
                  Close
                </button>
              </div>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2 text-xs">
              <div className="rounded-xl bg-[#FBF2F0]/70 p-3.5">
                <p className="font-bold uppercase text-[#5B0A22]/80">Customer &amp; Shipping</p>
                <p className="mt-1 font-semibold">{selected.shippingAddress?.fullName}</p>
                <p>{selected.shippingAddress?.phone}</p>
                <p>{selected.user?.email}</p>
                <p className="mt-1 text-slate-700">
                  {selected.shippingAddress?.line1} {selected.shippingAddress?.line2}, {selected.shippingAddress?.city},{' '}
                  {selected.shippingAddress?.state} – {selected.shippingAddress?.pincode}
                </p>
              </div>
              <div className="rounded-xl bg-[#FBF2F0]/70 p-3.5">
                <p className="font-bold uppercase text-[#5B0A22]/80">Payment Details</p>
                <div className="mt-1 flex items-center gap-2">
                  <span className="uppercase font-semibold">{selected.paymentMethod}</span>
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${paymentBadgeClasses(
                      selected.paymentStatus
                    )}`}
                  >
                    {selected.paymentStatus}
                  </span>
                </div>
                {selected.razorpayOrderId && <p className="mt-1">RZP Order: {selected.razorpayOrderId}</p>}
                {selected.razorpayPaymentId && <p>RZP Payment: {selected.razorpayPaymentId}</p>}
                <p className="mt-2">
                  Subtotal: {formatINR(selected.subtotal)} | Discount: -{formatINR(selected.discount)} | Shipping:{' '}
                  {formatINR(selected.shippingFee)}
                </p>
                <p className="mt-1 text-sm font-bold text-[#5B0A22]">Grand Total: {formatINR(selected.total)}</p>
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

            {/* India Post / Courier Dispatch Details */}
            <div className="mt-5 rounded-2xl border border-[#5B0A22]/20 bg-[#FBF2F0]/50 p-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div>
                  <h3 className="font-serif text-base font-bold text-[#5B0A22]">
                    Post / Courier Dispatch Details
                  </h3>
                  <p className="text-[11px] text-slate-600">
                    Enter India Post Speed Post / Registered Parcel or courier booking details. Customer will see this on their Order page &amp; email.
                  </p>
                </div>
                {trackingUrl && (
                  <a
                    href={trackingUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-lg border border-[#5B0A22]/30 bg-white px-3 py-1 text-[11px] font-semibold text-[#5B0A22] hover:bg-[#5B0A22] hover:text-white"
                  >
                    Open Tracking Site ↗
                  </a>
                )}
              </div>

              <div className="mb-3 flex flex-wrap gap-1.5">
                {POST_PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => applyPreset(p.label)}
                    className={`rounded-full border px-2.5 py-1 text-[10px] font-semibold transition ${
                      courierName === p.label
                        ? 'border-[#5B0A22] bg-[#5B0A22] text-white'
                        : 'border-[#5B0A22]/20 bg-white text-[#5B0A22] hover:bg-[#F4C9C7]/40'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="font-semibold text-slate-700">Post / Courier Service</label>
                  <input
                    value={courierName}
                    onChange={(e) => setCourierName(e.target.value)}
                    placeholder="e.g. India Post (Speed Post)"
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700">Consignment / Tracking / AWB #</label>
                  <input
                    value={trackingNumber}
                    onChange={(e) => setTrackingNumber(e.target.value)}
                    placeholder="e.g. EU123456789IN"
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700">Dispatch Date</label>
                  <input
                    type="date"
                    value={dispatchDate}
                    onChange={(e) => setDispatchDate(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700">Expected Delivery Date</label>
                  <input
                    type="date"
                    value={expectedDeliveryDate}
                    onChange={(e) => setExpectedDeliveryDate(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700">Booking Post Office / Branch</label>
                  <input
                    value={postOfficeName}
                    onChange={(e) => setPostOfficeName(e.target.value)}
                    placeholder="e.g. Pune GPO / Shivajinagar SO"
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700">Receipt / Slip Number</label>
                  <input
                    value={receiptNumber}
                    onChange={(e) => setReceiptNumber(e.target.value)}
                    placeholder="Booking receipt / counter no."
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700">Parcel Weight</label>
                  <input
                    value={parcelWeight}
                    onChange={(e) => setParcelWeight(e.target.value)}
                    placeholder="e.g. 500 g / 1.2 kg"
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700">Postage / Shipping Cost (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={postageCost}
                    onChange={(e) => setPostageCost(e.target.value)}
                    placeholder="e.g. 60"
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="font-semibold text-slate-700">Tracking URL (auto-filled for India Post)</label>
                  <input
                    value={trackingUrl}
                    onChange={(e) => setTrackingUrl(e.target.value)}
                    placeholder="https://www.indiapost.gov.in/..."
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="font-semibold text-slate-700">Internal Admin / Dispatch Note</label>
                  <input
                    value={adminNote}
                    onChange={(e) => setAdminNote(e.target.value)}
                    placeholder="Packed securely, fragile sticker added, etc..."
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
                  />
                </div>
              </div>

              <div className="mt-4 flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => saveDispatch(false)}
                  className="rounded-xl border border-[#5B0A22] bg-white px-4 py-2 font-semibold text-[#5B0A22] hover:bg-[#F4C9C7]/30 disabled:opacity-50"
                >
                  {saving ? 'Saving…' : 'Save Dispatch Details'}
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => saveDispatch(true)}
                  className="rounded-xl bg-[#5B0A22] px-5 py-2 font-semibold text-white hover:bg-[#3D0516] disabled:opacity-50"
                >
                  {saving ? 'Saving…' : 'Save & Mark Shipped'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
