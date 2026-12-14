import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/Auth';
import { api } from '../services/api';
import { formatINR } from '../utils/helpers';

type Stats = {
  totalProducts: number;
  publishedProducts: number;
  lowStockCount: number;
  outOfStockCount: number;
  totalOrders: number;
  pendingOrders: number;
  deliveredOrders: number;
  cancelledOrders: number;
  totalEnquiries: number;
  newEnquiries: number;
  totalUsers: number;
  totalRevenue: number;
  todayRevenue: number;
  todayOrders: number;
  monthlyRevenue: number;
};

type LowStockProduct = { _id: string; name: string; slug: string; stockQuantity: number; packSize: string };
type CategorySale = { _id: string; revenue: number; units: number };

type RecentOrder = {
  _id: string;
  orderNumber: string;
  total: number;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  createdAt: string;
  user?: { name: string; email: string };
};

export default function AdminHome() {
  const { user } = useAuth();
  const [stats, setStats] = useState<Stats | null>(null);
  const [lowStock, setLowStock] = useState<LowStockProduct[]>([]);
  const [catSales, setCatSales] = useState<CategorySale[]>([]);
  const [recent, setRecent] = useState<RecentOrder[]>([]);

  useEffect(() => {
    api<{
      stats: Stats;
      lowStockProducts: LowStockProduct[];
      categorySales: CategorySale[];
      recentOrders: RecentOrder[];
    }>('/admin/stats')
      .then((r) => {
        setStats(r.stats);
        setLowStock(r.lowStockProducts || []);
        setCatSales(r.categorySales || []);
        setRecent(r.recentOrders || []);
      })
      .catch(() => undefined);
  }, []);

  const maxCatRev = Math.max(1, ...catSales.map((c) => c.revenue));

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="eyebrow">HEALTHY DORA OWNER DASHBOARD</span>
          <h1 className="mt-1 font-serif text-3xl font-semibold">Welcome, {user?.name}</h1>
          <p className="mt-1 text-sm opacity-75">Live overview of revenue, orders, inventory alerts, and customers.</p>
        </div>
        <div className="flex gap-2">
          <Link to="/admin/products" className="rounded-xl bg-emerald-900 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800">
            + Manage Products
          </Link>
          <Link to="/admin/orders" className="rounded-xl border border-emerald-900/30 bg-white/80 px-4 py-2 text-xs font-semibold text-emerald-950 hover:bg-white">
            View Orders
          </Link>
        </div>
      </div>

      {stats && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-black/10 bg-white/85 p-5 text-slate-900 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Total Revenue</p>
            <p className="mt-2 font-serif text-3xl font-bold text-emerald-900">{formatINR(stats.totalRevenue)}</p>
            <p className="mt-1 text-xs text-slate-500">This month: {formatINR(stats.monthlyRevenue)}</p>
          </div>
          <div className="rounded-2xl border border-black/10 bg-white/85 p-5 text-slate-900 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Today&apos;s Sales</p>
            <p className="mt-2 font-serif text-3xl font-bold text-emerald-800">{formatINR(stats.todayRevenue)}</p>
            <p className="mt-1 text-xs text-slate-500">{stats.todayOrders} orders today</p>
          </div>
          <div className="rounded-2xl border border-black/10 bg-white/85 p-5 text-slate-900 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Total Orders</p>
            <p className="mt-2 font-serif text-3xl font-bold">{stats.totalOrders}</p>
            <p className="mt-1 text-xs text-amber-700">
              {stats.pendingOrders} active · {stats.deliveredOrders} delivered · {stats.cancelledOrders} cancelled
            </p>
          </div>
          <div className="rounded-2xl border border-black/10 bg-white/85 p-5 text-slate-900 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Customers &amp; Stock</p>
            <p className="mt-2 font-serif text-3xl font-bold">{stats.totalUsers}</p>
            <p className="mt-1 text-xs text-rose-700">
              {stats.lowStockCount} low stock · {stats.outOfStockCount} out of stock
            </p>
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-black/10 bg-white/85 p-6 text-slate-900 shadow-sm">
          <h2 className="font-serif text-xl font-semibold">Category-Wise Sales</h2>
          {catSales.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">No sales recorded yet.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {catSales.map((c) => (
                <div key={c._id}>
                  <div className="flex justify-between text-xs font-semibold">
                    <span>{c._id}</span>
                    <span>
                      {formatINR(c.revenue)} ({c.units} units)
                    </span>
                  </div>
                  <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-800 to-amber-500 transition-all duration-700"
                      style={{ width: `${Math.max(8, Math.round((c.revenue / maxCatRev) * 100))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-black/10 bg-white/85 p-6 text-slate-900 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-xl font-semibold">Low Stock Alerts</h2>
            <Link to="/admin/products" className="text-xs font-semibold text-emerald-800 hover:underline">
              Manage Stock →
            </Link>
          </div>
          {lowStock.length === 0 ? (
            <p className="mt-4 text-sm text-emerald-700">All active products have healthy stock levels.</p>
          ) : (
            <div className="mt-4 divide-y divide-slate-200 text-sm">
              {lowStock.map((p) => (
                <div key={p._id} className="flex items-center justify-between py-2.5">
                  <div>
                    <p className="font-semibold">{p.name}</p>
                    <p className="text-xs text-slate-500">{p.packSize}</p>
                  </div>
                  <span className="rounded-full bg-amber-100 px-3 py-0.5 text-xs font-bold text-amber-800">
                    {p.stockQuantity} left
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="rounded-2xl border border-black/10 bg-white/85 p-6 text-slate-900 shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-xl font-semibold">Recent Orders</h2>
          <Link to="/admin/orders" className="text-xs font-semibold text-emerald-800 hover:underline">
            View All →
          </Link>
        </div>
        {recent.length === 0 ? (
          <p className="mt-4 text-sm text-slate-500">No orders yet.</p>
        ) : (
          <div className="mt-4 divide-y divide-slate-200 text-sm">
            {recent.map((o) => (
              <div key={o._id} className="flex items-center justify-between py-3">
                <div>
                  <p className="font-semibold">{o.orderNumber}</p>
                  <p className="text-xs text-slate-500">
                    {o.user?.name || 'Customer'} · {o.paymentMethod.toUpperCase()} ({o.paymentStatus})
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-bold">{formatINR(o.total)}</p>
                  <span className="text-xs uppercase text-emerald-800">{o.status}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
