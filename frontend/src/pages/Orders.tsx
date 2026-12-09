import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import Loader from '../components/Loader';
import { useAuth } from '../context/Auth';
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
  items: { name: string; quantity: number }[];
};

export default function Orders() {
  const { user, loading: authLoading } = useAuth();
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    api<{ orders: OrderRow[] }>('/orders')
      .then((r) => setOrders(r.orders || []))
      .finally(() => setLoading(false));
  }, [user]);

  if (authLoading) return <Loader />;
  if (!user) return <Navigate to="/login" replace state={{ from: '/orders' }} />;

  return (
    <main className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="font-serif text-3xl font-semibold text-forest">My Orders</h1>
      {loading ? (
        <Loader />
      ) : orders.length === 0 ? (
        <div className="mt-8 rounded-3xl border border-gold/30 bg-white p-12 text-center">
          <p className="font-serif text-2xl text-forest">No orders placed yet</p>
          <Link to="/shop" className="mt-5 inline-block rounded-full bg-forest px-6 py-3 text-sm font-semibold text-cream">
            Explore DORA Shop
          </Link>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {orders.map((o) => (
            <Link
              key={o._id}
              to={`/orders/${o._id}`}
              className="dora-card flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-gold/30 bg-white p-5"
            >
              <div>
                <p className="font-serif text-lg font-semibold text-forest">{o.orderNumber}</p>
                <p className="text-xs text-ink/60">
                  {new Date(o.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })} •{' '}
                  {o.items.map((i) => `${i.name} ×${i.quantity}`).join(', ')}
                </p>
              </div>
              <div className="text-right">
                <p className="text-base font-bold text-forest">{formatINR(o.total)}</p>
                <span className="mt-1 inline-block rounded-full bg-cream px-3 py-0.5 text-xs font-semibold uppercase text-forest">
                  {o.status}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </main>
  );
}
