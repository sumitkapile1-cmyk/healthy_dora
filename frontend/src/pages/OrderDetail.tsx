import { useEffect, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import Loader from '../components/Loader';
import { useAuth } from '../context/Auth';
import { api } from '../services/api';
import { formatINR } from '../utils/helpers';

type FullOrder = {
  _id: string;
  orderNumber: string;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  subtotal: number;
  discount: number;
  shippingFee: number;
  total: number;
  createdAt: string;
  courierName?: string;
  trackingNumber?: string;
  trackingUrl?: string;
  dispatchDate?: string;
  expectedDeliveryDate?: string;
  postOfficeName?: string;
  shippingAddress: {
    fullName: string;
    phone: string;
    line1: string;
    line2?: string;
    city: string;
    state: string;
    pincode: string;
  };
  items: { name: string; packSize: string; image?: string; quantity: number; unitPrice: number; lineTotal: number }[];
};

export default function OrderDetail() {
  const { id } = useParams();
  const { user, loading: authLoading } = useAuth();
  const [order, setOrder] = useState<FullOrder | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user || !id) return;
    api<{ order: FullOrder }>(`/orders/${id}`)
      .then((r) => setOrder(r.order))
      .finally(() => setLoading(false));
  }, [user, id]);

  if (authLoading) return <Loader />;
  if (!user) return <Navigate to="/login" replace />;
  if (loading) return <Loader />;
  if (!order) return <main className="mx-auto max-w-3xl px-4 py-12 text-center">Order not found.</main>;

  async function cancelOrder() {
    if (!order) return;
    const res = await api<{ order: FullOrder }>(`/orders/${order._id}/cancel`, { method: 'POST' });
    setOrder(res.order);
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-10">
      <Link to="/orders" className="text-xs font-semibold text-forest hover:underline">
        ← Back to My Orders
      </Link>

      <div className="mt-4 rounded-3xl border border-gold/35 bg-white p-6 md:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gold/25 pb-5">
          <div>
            <p className="text-xs uppercase tracking-widest text-ink/60">Order Reference</p>
            <h1 className="font-serif text-3xl font-semibold text-forest">{order.orderNumber}</h1>
          </div>
          <div className="text-right">
            <span className="rounded-full bg-forest px-4 py-1.5 text-xs font-bold uppercase text-gold">
              {order.status.replace(/_/g, ' ')}
            </span>
            <p className="mt-2 flex items-center justify-end gap-1.5 text-xs text-ink/70">
              <span>Payment: {order.paymentMethod.toUpperCase()}</span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                  order.paymentStatus === 'paid'
                    ? 'bg-emerald-100 text-emerald-800'
                    : order.paymentStatus === 'refunded'
                    ? 'bg-yellow-100 text-yellow-800'
                    : order.paymentStatus === 'failed'
                    ? 'bg-rose-100 text-rose-800'
                    : 'bg-slate-100 text-slate-700'
                }`}
              >
                {order.paymentStatus}
              </span>
            </p>
          </div>
        </div>

        {(order.trackingNumber || order.courierName) && (
          <div className="mt-5 rounded-2xl border border-gold/40 bg-cream/70 p-4 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-forest/80">
                  Shipment &amp; Post Tracking
                </p>
                <p className="mt-1 font-serif text-lg font-semibold text-forest">
                  {order.courierName || 'India Post'}
                </p>
                {order.trackingNumber && (
                  <p className="mt-0.5 text-xs text-ink/80">
                    Consignment / Tracking ID:{' '}
                    <span className="font-mono font-bold text-forest">{order.trackingNumber}</span>
                  </p>
                )}
                {(order.dispatchDate || order.expectedDeliveryDate || order.postOfficeName) && (
                  <p className="mt-1 text-xs text-ink/65">
                    {order.dispatchDate ? `Dispatched: ${order.dispatchDate}` : ''}
                    {order.dispatchDate && order.expectedDeliveryDate ? ' • ' : ''}
                    {order.expectedDeliveryDate ? `Expected Delivery: ${order.expectedDeliveryDate}` : ''}
                    {order.postOfficeName ? ` • Branch: ${order.postOfficeName}` : ''}
                  </p>
                )}
              </div>
              {order.trackingUrl && (
                <a
                  href={order.trackingUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-full bg-forest px-5 py-2 text-xs font-semibold text-cream hover:opacity-90"
                >
                  Track Parcel →
                </a>
              )}
            </div>
          </div>
        )}

        <div className="mt-6 space-y-3">
          {order.items.map((item, idx) => (
            <div key={idx} className="flex items-center justify-between gap-4 rounded-2xl bg-cream/60 p-3.5">
              <div className="flex items-center gap-3">
                <img
                  src={item.image || '/images/hero-dora.jpg'}
                  alt={item.name}
                  className="h-14 w-14 rounded-xl bg-white object-contain p-1"
                />
                <div>
                  <p className="font-serif text-base font-semibold text-forest">{item.name}</p>
                  <p className="text-xs text-ink/65">
                    {item.packSize} • Qty {item.quantity} × {formatINR(item.unitPrice)}
                  </p>
                </div>
              </div>
              <p className="font-bold text-forest">{formatINR(item.lineTotal)}</p>
            </div>
          ))}
        </div>

        <div className="mt-6 grid gap-6 border-t border-gold/25 pt-6 md:grid-cols-2">
          <div className="text-sm">
            <h2 className="font-serif text-lg font-semibold text-forest">Delivery Address</h2>
            <p className="mt-1 font-medium">{order.shippingAddress.fullName}</p>
            <p className="text-ink/75">
              {order.shippingAddress.line1}
              {order.shippingAddress.line2 ? `, ${order.shippingAddress.line2}` : ''}, {order.shippingAddress.city},{' '}
              {order.shippingAddress.state} - {order.shippingAddress.pincode}
            </p>
            <p className="text-xs text-ink/60">Phone: {order.shippingAddress.phone}</p>
          </div>

          <dl className="space-y-1.5 text-sm">
            <div className="flex justify-between">
              <dt className="text-ink/70">Subtotal</dt>
              <dd>{formatINR(order.subtotal)}</dd>
            </div>
            {order.discount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <dt>Discount</dt>
                <dd>−{formatINR(order.discount)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-ink/70">Shipping</dt>
              <dd>{order.shippingFee === 0 ? 'FREE' : formatINR(order.shippingFee)}</dd>
            </div>
            <div className="flex justify-between border-t border-gold/25 pt-2 text-base font-bold text-forest">
              <dt>Total</dt>
              <dd>{formatINR(order.total)}</dd>
            </div>
          </dl>
        </div>

        {['pending', 'confirmed'].includes(order.status) && (
          <div className="mt-6 text-right">
            <button
              type="button"
              onClick={cancelOrder}
              className="rounded-full border border-rose-300 px-5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50"
            >
              Cancel Order
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
