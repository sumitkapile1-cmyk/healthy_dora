import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/Auth';
import { api, apiPeek } from '../services/api';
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
  activeCustomers: number;
  totalRevenue: number;
  todayRevenue: number;
  todayOrders: number;
  monthlyRevenue: number;
  yearlyRevenue: number;
};

type DailySale = { _id: string; revenue: number; orders: number };
type CategorySale = { _id: string; revenue: number; units: number };
type TopProduct = { _id: string; units: number; revenue: number };
type LowStockProduct = { _id: string; name: string; stockQuantity: number; packSize: string };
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

function useCountUp(target: number, duration = 300) {
  const [val, setVal] = useState(0);
  useEffect(() => {
    const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced || target === 0) {
      setVal(target);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const step = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      setVal(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return val;
}

function StatCard3D({
  label,
  value,
  isCurrency = false,
  sub,
  accent = 'emerald',
}: {
  label: string;
  value: number;
  isCurrency?: boolean;
  sub: string;
  accent?: 'emerald' | 'gold' | 'amber' | 'rose';
}) {
  const count = useCountUp(value);
  const accentMap = {
    emerald: 'text-[#5b0a22] dark:text-[#f4c9c7]',
    gold: 'text-[#731430] dark:text-[#e6ca82]',
    amber: 'text-[#3d0516] dark:text-[#f4c9c7]',
    rose: 'text-[#8c1d40] dark:text-rose-300',
  };
  return (
    <div className="admin-card-3d p-5">
      <p className="text-[11px] font-bold uppercase tracking-wider opacity-65">{label}</p>
      <p className={`mt-2 font-sans text-3xl font-bold tracking-tight ${accentMap[accent]}`}>
        {isCurrency ? formatINR(count) : count}
      </p>
      <p className="mt-1.5 text-xs opacity-70">{sub}</p>
    </div>
  );
}

type StatsResponse = {
  stats: Stats;
  dailySales: DailySale[];
  categorySales: CategorySale[];
  topProducts: TopProduct[];
  lowStockProducts: LowStockProduct[];
  recentOrders: RecentOrder[];
};

export default function AdminHome() {
  const { user } = useAuth();
  const cached = apiPeek<StatsResponse>('/admin/stats');
  const [stats, setStats] = useState<Stats | null>(() => cached?.stats || null);
  const [daily, setDaily] = useState<DailySale[]>(() => cached?.dailySales || []);
  const [catSales, setCatSales] = useState<CategorySale[]>(() => cached?.categorySales || []);
  const [topProducts, setTopProducts] = useState<TopProduct[]>(() => cached?.topProducts || []);
  const [lowStock, setLowStock] = useState<LowStockProduct[]>(() => cached?.lowStockProducts || []);
  const [recent, setRecent] = useState<RecentOrder[]>(() => cached?.recentOrders || []);

  async function load(fresh = false) {
    const r = await api<StatsResponse>('/admin/stats', { fresh });
    setStats(r.stats);
    setDaily(r.dailySales || []);
    setCatSales(r.categorySales || []);
    setTopProducts(r.topProducts || []);
    setLowStock(r.lowStockProducts || []);
    setRecent(r.recentOrders || []);
  }

  useEffect(() => {
    void load(false).catch(() => undefined);
    const onLive = () => void load(true).catch(() => undefined);
    window.addEventListener('dora-admin-live', onLive);
    return () => window.removeEventListener('dora-admin-live', onLive);
  }, []);

  const dailyMap = new Map(daily.map((d) => [d._id, d]));
  const full14 = Array.from({ length: 14 }, (_, i) => {
    const dt = new Date();
    dt.setDate(dt.getDate() - (13 - i));
    const key = dt.toISOString().slice(0, 10);
    const found = dailyMap.get(key);
    return { _id: key, label: dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }), revenue: found?.revenue || 0, orders: found?.orders || 0 };
  });

  const maxDaily = Math.max(1, ...full14.map((d) => d.revenue));
  const maxCat = Math.max(1, ...catSales.map((c) => c.revenue));

  const svgPoints = full14
    .map((d, idx) => {
      const x = (idx / 13) * 300;
      const y = 92 - (d.revenue / maxDaily) * 74;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  const areaPoints = `0,92 ${svgPoints} 300,92`;

  return (
    <div className="mx-auto max-w-7xl space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="eyebrow">3D ENTERPRISE COMMAND CENTER</span>
          <h1 className="mt-1 font-serif text-3xl font-semibold">Welcome, {user?.name}</h1>
          <p className="mt-1 text-sm opacity-75">Real-time Healthy DORA sales, live orders, customers, and inventory intelligence.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/admin/products" className="rounded-xl bg-[#5b0a22] px-4 py-2 text-xs font-semibold text-white shadow transition hover:bg-[#3d0516]">
            + Add Product
          </Link>
          <Link to="/admin/orders" className="rounded-xl border border-gold/40 bg-white/80 px-4 py-2 text-xs font-semibold text-slate-900 hover:bg-white">
            Live Orders
          </Link>
          <Link to="/admin/analytics" className="rounded-xl border border-gold/40 bg-white/80 px-4 py-2 text-xs font-semibold text-slate-900 hover:bg-white">
            Full Reports
          </Link>
        </div>
      </div>

      {stats && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard3D label="Total Revenue" value={stats.totalRevenue} isCurrency sub={`Monthly: ${formatINR(stats.monthlyRevenue)} · Yearly: ${formatINR(stats.yearlyRevenue)}`} accent="emerald" />
          <StatCard3D label="Today's Revenue" value={stats.todayRevenue} isCurrency sub={`${stats.todayOrders} orders placed today`} accent="gold" />
          <StatCard3D label="Total & Pending Orders" value={stats.totalOrders} sub={`${stats.pendingOrders} pending · ${stats.deliveredOrders} completed`} accent="amber" />
          <StatCard3D label="Customers & Stock Alerts" value={stats.totalUsers} sub={`${stats.activeCustomers} active buyers · ${stats.lowStockCount} low / ${stats.outOfStockCount} out`} accent="rose" />
        </div>
      )}

      {/* Animated Charts Row */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="admin-card-3d p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-xl font-semibold text-[#3d0516] dark:text-[#fbf2f0]">14-Day Revenue Trend</h2>
            <span className="rounded-full bg-[#5b0a22]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#5b0a22] dark:bg-white/10 dark:text-[#f4c9c7]">
              {daily.length} active day(s)
            </span>
          </div>
          <div className="mt-4">
            <svg viewBox="0 0 300 100" className="h-36 w-full overflow-visible">
              <defs>
                <linearGradient id="doraLineGrad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#5b0a22" />
                  <stop offset="100%" stopColor="#d6b45c" />
                </linearGradient>
                <linearGradient id="doraAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#5b0a22" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#5b0a22" stopOpacity="0.0" />
                </linearGradient>
              </defs>
              <line x1="0" y1="22" x2="300" y2="22" stroke="currentColor" strokeOpacity="0.08" strokeDasharray="3 3" />
              <line x1="0" y1="57" x2="300" y2="57" stroke="currentColor" strokeOpacity="0.08" strokeDasharray="3 3" />
              <line x1="0" y1="92" x2="300" y2="92" stroke="currentColor" strokeOpacity="0.12" />
              <polygon fill="url(#doraAreaGrad)" points={areaPoints} />
              <polyline fill="none" stroke="url(#doraLineGrad)" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" points={svgPoints} />
              {full14.map((d, idx) => {
                if (d.revenue <= 0) return null;
                const x = (idx / 13) * 300;
                const y = 92 - (d.revenue / maxDaily) * 74;
                return <circle key={d._id} cx={x} cy={y} r="4" fill="#f4c9c7" stroke="#5b0a22" strokeWidth="2" />;
              })}
            </svg>
            <div className="mt-2 flex justify-between text-[11px] font-medium text-[#6b5350] dark:text-[#d4b8b5]">
              <span>{full14[0]?.label}</span>
              <span>{full14[6]?.label}</span>
              <span>{full14[13]?.label}</span>
            </div>
          </div>
        </div>

        <div className="admin-card-3d p-6">
          <h2 className="font-serif text-xl font-semibold">Category-Wise Revenue</h2>
          {catSales.length === 0 ? (
            <p className="mt-6 text-sm opacity-60">No category sales recorded yet.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {catSales.map((c) => (
                <div key={c._id}>
                  <div className="flex justify-between text-xs font-semibold">
                    <span>{c._id}</span>
                    <span>{formatINR(c.revenue)} · {c.units} units</span>
                  </div>
                  <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#5b0a22] to-[#d6b45c] transition-all duration-700"
                      style={{ width: `${Math.max(8, Math.round((c.revenue / maxCat) * 100))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Top Products + Low Stock + Recent Orders */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="admin-card-3d p-6">
          <h2 className="font-serif text-xl font-semibold">Best-Selling Products</h2>
          {topProducts.length === 0 ? (
            <p className="mt-4 text-xs opacity-60">No sales recorded yet.</p>
          ) : (
            <div className="mt-4 space-y-3 text-xs">
              {topProducts.map((tp) => (
                <div key={tp._id} className="flex items-center justify-between border-b border-black/10 pb-2">
                  <div>
                    <p className="font-semibold">{tp._id}</p>
                    <p className="opacity-65">{tp.units} sold</p>
                  </div>
                  <span className="font-bold text-emerald-700 dark:text-gold">{formatINR(tp.revenue)}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="admin-card-3d p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-xl font-semibold">Low Stock Warnings</h2>
            <Link to="/admin/inventory" className="text-xs font-semibold text-emerald-700 dark:text-gold hover:underline">
              Inventory →
            </Link>
          </div>
          {lowStock.length === 0 ? (
            <p className="mt-4 text-xs text-emerald-700 dark:text-emerald-300">All products are well-stocked (&gt;10 units).</p>
          ) : (
            <div className="mt-4 space-y-2.5 text-xs">
              {lowStock.map((p) => (
                <div key={p._id} className="flex items-center justify-between rounded-xl bg-amber-500/10 px-3 py-2">
                  <div>
                    <p className="font-semibold">{p.name}</p>
                    <p className="opacity-65">{p.packSize}</p>
                  </div>
                  <span className="animate-pulse rounded-full bg-amber-500/25 px-2.5 py-0.5 font-bold text-amber-800 dark:text-amber-300">
                    {p.stockQuantity} left
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="admin-card-3d p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-xl font-semibold">Live Recent Orders</h2>
            <Link to="/admin/orders" className="text-xs font-semibold text-emerald-700 dark:text-gold hover:underline">
              View All →
            </Link>
          </div>
          {recent.length === 0 ? (
            <p className="mt-4 text-xs opacity-60">No orders placed yet.</p>
          ) : (
            <div className="mt-4 space-y-2.5 text-xs">
              {recent.slice(0, 6).map((o) => (
                <div key={o._id} className="flex items-center justify-between border-b border-black/10 pb-2">
                  <div>
                    <p className="font-bold">{o.orderNumber}</p>
                    <p className="opacity-65">{o.user?.name || 'Customer'} · {o.paymentMethod.toUpperCase()}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold">{formatINR(o.total)}</p>
                    <span className="uppercase text-[10px] font-semibold text-emerald-700 dark:text-gold">{o.status}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
