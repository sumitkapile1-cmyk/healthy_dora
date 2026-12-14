import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import Loader from '../components/Loader';
import { useAuth } from '../context/Auth';
import { useCart } from '../context/Cart';
import { useWishlist } from '../context/Wishlist';
import { api } from '../services/api';
import { formatINR } from '../utils/helpers';

type OrderSummary = {
  _id: string;
  orderNumber: string;
  total: number;
  status: string;
  paymentStatus: string;
  createdAt: string;
  items: { name: string; quantity: number }[];
};

type AddressSummary = {
  _id: string;
  label?: string;
  fullName: string;
  line1: string;
  city: string;
  state: string;
  pincode: string;
  isDefault?: boolean;
};

const statusColors: Record<string, string> = {
  pending: 'bg-amber-100 text-amber-800',
  confirmed: 'bg-sky-100 text-sky-800',
  packed: 'bg-indigo-100 text-indigo-800',
  shipped: 'bg-purple-100 text-purple-800',
  delivered: 'bg-emerald-100 text-emerald-800',
  cancelled: 'bg-rose-100 text-rose-800',
};

export default function Account() {
  const { user, loading, logout } = useAuth();
  const { count: cartCount } = useCart();
  const { count: wishlistCount, items: wishlistItems } = useWishlist();
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [addresses, setAddresses] = useState<AddressSummary[]>([]);

  useEffect(() => {
    if (!user) return;
    api<{ orders: OrderSummary[] }>('/orders')
      .then((r) => setOrders(r.orders || []))
      .catch(() => undefined);
    api<{ addresses: AddressSummary[] }>('/addresses')
      .then((r) => setAddresses(r.addresses || []))
      .catch(() => undefined);
  }, [user]);

  if (loading) return <Loader />;
  if (!user) return <Navigate to="/login" replace state={{ from: '/account' }} />;

  const initials = user.name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0].toUpperCase())
    .join('');

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:py-10">
      {/* Premium Forest Green Hero Profile Card */}
      <section className="relative overflow-hidden rounded-3xl border border-gold/30 bg-gradient-to-br from-forest via-deep to-[#04130d] p-6 text-cream shadow-xl sm:p-9">
        <div className="pointer-events-none absolute -right-16 -top-16 h-60 w-60 rounded-full bg-gold/10 blur-3xl" />

        <div className="relative flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div className="flex items-center gap-4 sm:gap-5">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-gold/50 bg-gold/15 font-serif text-2xl font-bold text-gold shadow-inner sm:h-20 sm:w-20">
              {initials || 'HD'}
            </div>
            <div className="min-w-0">
              <span className="inline-block rounded-full border border-gold/40 bg-gold/10 px-3 py-0.5 text-[10px] font-semibold uppercase tracking-[0.22em] text-gold">
                {user.role === 'admin' ? 'Owner & Admin Account' : 'Healthy DORA Member'}
              </span>
              <h1 className="mt-2 truncate font-serif text-2xl font-semibold text-white sm:text-4xl">
                Welcome back, {user.name}
              </h1>
              <p className="mt-1 truncate text-xs text-cream/80 sm:text-sm">
                {user.email}
                {user.phone ? ` · ${user.phone}` : ''}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            {user.role === 'admin' && (
              <Link
                to="/admin"
                className="btn-shimmer rounded-full bg-gold px-5 py-2.5 text-xs font-semibold text-deep shadow transition hover:bg-[#e5c879]"
              >
                Admin Dashboard →
              </Link>
            )}
            <button
              type="button"
              onClick={logout}
              className="rounded-full border border-gold/50 px-5 py-2.5 text-xs font-semibold text-cream transition hover:bg-white/10"
            >
              Sign Out
            </button>
          </div>
        </div>
      </section>

      {/* Account Overview Metrics */}
      <section className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Link to="/orders" className="dora-card rounded-2xl border border-gold/30 bg-white p-5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-forest/60">Total Orders</p>
          <p className="mt-2 font-serif text-3xl font-bold text-forest">{orders.length}</p>
          <span className="mt-1 inline-block text-xs font-medium text-emerald-800">View order history →</span>
        </Link>
        <Link to="/addresses" className="dora-card rounded-2xl border border-gold/30 bg-white p-5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-forest/60">Saved Addresses</p>
          <p className="mt-2 font-serif text-3xl font-bold text-forest">{addresses.length}</p>
          <span className="mt-1 inline-block text-xs font-medium text-emerald-800">Manage delivery spots →</span>
        </Link>
        <Link to="/wishlist" className="dora-card rounded-2xl border border-gold/30 bg-white p-5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-forest/60">Wishlist</p>
          <p className="mt-2 font-serif text-3xl font-bold text-forest">{wishlistCount}</p>
          <span className="mt-1 inline-block text-xs font-medium text-emerald-800">Saved favorites →</span>
        </Link>
        <Link to="/cart" className="dora-card rounded-2xl border border-gold/30 bg-white p-5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-forest/60">Shopping Cart</p>
          <p className="mt-2 font-serif text-3xl font-bold text-forest">{cartCount}</p>
          <span className="mt-1 inline-block text-xs font-medium text-emerald-800">Proceed to checkout →</span>
        </Link>
      </section>

      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        {/* Recent Orders Panel */}
        <section className="rounded-3xl border border-gold/30 bg-white p-6 shadow-sm lg:col-span-2">
          <div className="flex items-center justify-between border-b border-gold/20 pb-4">
            <div>
              <h2 className="font-serif text-2xl font-semibold text-forest">Recent Orders</h2>
              <p className="text-xs text-ink/60">Track shipments and view order invoices</p>
            </div>
            <Link to="/orders" className="text-xs font-semibold text-forest hover:text-gold">
              All Orders →
            </Link>
          </div>

          {orders.length === 0 ? (
            <div className="py-10 text-center">
              <p className="font-serif text-lg text-forest">No orders placed yet</p>
              <p className="mt-1 text-xs text-ink/60">Explore our dehydrated fruits, powders, and herbal superfoods.</p>
              <Link
                to="/categories"
                className="mt-4 inline-block rounded-full bg-forest px-6 py-2.5 text-xs font-semibold text-cream transition hover:bg-deep"
              >
                Start Shopping
              </Link>
            </div>
          ) : (
            <div className="mt-4 divide-y divide-gold/15">
              {orders.slice(0, 4).map((o) => (
                <Link
                  key={o._id}
                  to={`/orders/${o._id}`}
                  className="flex flex-wrap items-center justify-between gap-3 py-3.5 transition hover:bg-cream/40 px-2 rounded-xl"
                >
                  <div>
                    <p className="text-sm font-bold text-forest">{o.orderNumber}</p>
                    <p className="text-xs text-ink/60">
                      {new Date(o.createdAt).toLocaleDateString('en-IN')} · {o.items?.length || 0} item(s)
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span
                      className={`rounded-full px-3 py-1 text-[10px] font-bold uppercase ${
                        statusColors[o.status] || 'bg-stone-100 text-stone-700'
                      }`}
                    >
                      {o.status}
                    </span>
                    <span className="font-bold text-forest">{formatINR(o.total)}</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Profile & Addresses Sidebar */}
        <div className="space-y-6">
          <section className="rounded-3xl border border-gold/30 bg-white p-6 shadow-sm">
            <h2 className="font-serif text-xl font-semibold text-forest">Profile Information</h2>
            <dl className="mt-4 space-y-2.5 text-xs">
              <div className="flex justify-between gap-2 border-b border-gold/15 pb-2">
                <dt className="text-ink/60">Name</dt>
                <dd className="font-semibold text-forest">{user.name}</dd>
              </div>
              <div className="flex justify-between gap-2 border-b border-gold/15 pb-2">
                <dt className="text-ink/60">Email</dt>
                <dd className="truncate font-semibold text-forest">{user.email}</dd>
              </div>
              <div className="flex justify-between gap-2 border-b border-gold/15 pb-2">
                <dt className="text-ink/60">Phone</dt>
                <dd className="font-semibold text-forest">{user.phone || 'Not added'}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-ink/60">Verification</dt>
                <dd className="font-semibold text-emerald-700">{user.isVerified ? 'Verified ✓' : 'Pending'}</dd>
              </div>
            </dl>
          </section>

          <section className="rounded-3xl border border-gold/30 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-xl font-semibold text-forest">Saved Addresses</h2>
              <Link to="/addresses" className="text-xs font-semibold text-forest hover:text-gold">
                Manage →
              </Link>
            </div>
            {addresses.length === 0 ? (
              <p className="mt-3 text-xs text-ink/60">No saved addresses yet. Add one for faster checkout.</p>
            ) : (
              <div className="mt-3 space-y-2.5 text-xs">
                {addresses.slice(0, 2).map((a) => (
                  <div key={a._id} className="rounded-xl bg-cream/70 p-3">
                    <p className="font-semibold text-forest">
                      {a.fullName} {a.label && <span className="text-[10px] text-gold uppercase">({a.label})</span>}
                    </p>
                    <p className="mt-0.5 text-ink/70">
                      {a.line1}, {a.city}, {a.state} – {a.pincode}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>

          {wishlistItems.length > 0 && (
            <section className="rounded-3xl border border-gold/30 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-xl font-semibold text-forest">Wishlist Highlights</h2>
                <Link to="/wishlist" className="text-xs font-semibold text-forest hover:text-gold">
                  View All →
                </Link>
              </div>
              <div className="mt-3 flex gap-2 overflow-x-auto">
                {wishlistItems.slice(0, 4).map((w) => (
                  <Link key={w._id} to={`/product/${w.slug}`} className="shrink-0">
                    <img
                      src={w.mainImage}
                      alt={w.name}
                      className="h-14 w-14 rounded-xl border border-gold/25 bg-cream object-contain p-1"
                    />
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </main>
  );
}
