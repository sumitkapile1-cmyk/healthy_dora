import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/Auth';
import { api } from '../services/api';
import { formatINR } from '../utils/helpers';

type Stats = {
  totalProducts: number;
  publishedProducts: number;
  totalOrders: number;
  pendingOrders: number;
  totalEnquiries: number;
  newEnquiries: number;
  totalUsers: number;
  totalRevenue: number;
};

type RecentOrder = {
  _id: string;
  orderNumber: string;
  total: number;
  status: string;
  user?: { name: string; email: string };
};

export default function AdminHome() {
  const { user } = useAuth();
  const [stats, setStats] = useState<Stats | null>(null);
  const [recent, setRecent] = useState<RecentOrder[]>([]);

  useEffect(() => {
    api<{ stats: Stats; recentOrders: RecentOrder[] }>('/admin/stats')
      .then((r) => {
        setStats(r.stats);
        setRecent(r.recentOrders || []);
      })
      .catch(() => undefined);
  }, []);

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <div>
        <span className="eyebrow">DORA ADMIN</span>
        <h1 className="mt-1 font-serif text-3xl font-semibold">Welcome, {user?.name}</h1>
        <p className="mt-1 text-sm opacity-75">Live overview of DORA Naturals catalogue, orders, and bulk enquiries.</p>
      </div>

      {stats && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-black/10 bg-white/80 p-5 text-slate-900 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Revenue</p>
            <p className="mt-2 font-serif text-3xl font-bold text-emerald-900">{formatINR(stats.totalRevenue)}</p>
          </div>
          <div className="rounded-2xl border border-black/10 bg-white/80 p-5 text-slate-900 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Orders</p>
            <p className="mt-2 font-serif text-3xl font-bold">{stats.totalOrders}</p>
            <p className="text-xs text-amber-700">{stats.pendingOrders} active</p>
          </div>
          <div className="rounded-2xl border border-black/10 bg-white/80 p-5 text-slate-900 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Products</p>
            <p className="mt-2 font-serif text-3xl font-bold">{stats.publishedProducts}</p>
            <p className="text-xs text-slate-500">of {stats.totalProducts} total</p>
          </div>
          <div className="rounded-2xl border border-black/10 bg-white/80 p-5 text-slate-900 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Enquiries</p>
            <p className="mt-2 font-serif text-3xl font-bold">{stats.totalEnquiries}</p>
            <p className="text-xs text-emerald-700">{stats.newEnquiries} new</p>
          </div>
        </div>
      )}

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
                  <p className="text-xs text-slate-500">{o.user?.name || 'Customer'}</p>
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
