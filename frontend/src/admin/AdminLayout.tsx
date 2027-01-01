import { ReactNode, Suspense, useEffect, useRef, useState } from 'react';
import { Link, Navigate, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/Auth';
import { api } from '../services/api';
import AdminLogin from './AdminLogin';
import './admin.css';

function Ico({ children }: { children: ReactNode }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  );
}

const PanelIcon = () => <Ico><rect width="18" height="18" x="3" y="3" rx="2" /><path d="M9 3v18" /></Ico>;
const DashIcon = () => <Ico><rect width="7" height="9" x="3" y="3" rx="1" /><rect width="7" height="5" x="14" y="3" rx="1" /><rect width="7" height="9" x="14" y="12" rx="1" /><rect width="7" height="5" x="3" y="16" rx="1" /></Ico>;
const BoxIcon = () => <Ico><path d="M21 8v8a2 2 0 0 1-1 1.73l-7 4a2 2 0 0 1-2 0l-7-4A2 2 0 0 1 3 16V8a2 2 0 0 1 1-1.73l7-4a2 2 0 0 1 2 0l7 4A2 2 0 0 1 21 8Z" /><path d="M12 22V12" /><path d="m3.3 7 8.7 5 8.7-5" /></Ico>;
const GridIcon = () => <Ico><rect width="7" height="7" x="3" y="3" rx="1" /><rect width="7" height="7" x="14" y="3" rx="1" /><rect width="7" height="7" x="14" y="14" rx="1" /><rect width="7" height="7" x="3" y="14" rx="1" /></Ico>;
const BagIcon = () => <Ico><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" /><path d="M3 6h18" /><path d="M16 10a4 4 0 0 1-8 0" /></Ico>;
const UsersIcon = () => <Ico><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></Ico>;
const LayersIcon = () => <Ico><path d="m12 2 9 4.5-9 4.5L3 6.5 12 2Z" /><path d="m3 12 9 4.5 9-4.5" /><path d="m3 17.5 9 4.5 9-4.5" /></Ico>;
const CardIcon = () => <Ico><rect width="20" height="14" x="2" y="5" rx="2" /><path d="M2 10h20" /></Ico>;
const MsgIcon = () => <Ico><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></Ico>;
const TagIcon = () => <Ico><path d="M12 2H2v10l9.29 9.29c.94.94 2.48.94 3.42 0l6.58-6.58c.94-.94.94-2.48 0-3.42L12 2Z" /><path d="M7 7h.01" /></Ico>;
const ChartIcon = () => <Ico><path d="M3 3v18h18" /><path d="m19 9-5 5-4-4-3 3" /></Ico>;
const GlobeIcon = () => <Ico><circle cx="12" cy="12" r="10" /><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" /><path d="M2 12h20" /></Ico>;
const GearIcon = () => <Ico><circle cx="12" cy="12" r="3" /><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" /></Ico>;
const BellIcon = () => <Ico><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" /></Ico>;
const StoreIcon = () => <Ico><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><path d="M9 22V12h6v10" /></Ico>;
const LogoutIcon = () => <Ico><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path d="m16 17 5-5-5-5" /><path d="M21 12H9" /></Ico>;

type AdminNotif = {
  _id: string;
  type: string;
  title: string;
  message: string;
  link?: string;
  meta?: {
    orderNumber?: string;
    customerName?: string;
    itemCount?: number;
    total?: number;
    paymentStatus?: string;
  };
  isRead: boolean;
  createdAt: string;
};

const menu = [
  { to: '/admin', label: 'Dashboard Overview', icon: <DashIcon />, end: true },
  { to: '/admin/products', label: 'Products', icon: <BoxIcon /> },
  { to: '/admin/categories', label: 'Categories', icon: <GridIcon /> },
  { to: '/admin/orders', label: 'Orders', icon: <BagIcon /> },
  { to: '/admin/customers', label: 'Customers', icon: <UsersIcon /> },
  { to: '/admin/inventory', label: 'Inventory', icon: <LayersIcon /> },
  { to: '/admin/payments', label: 'Payments', icon: <CardIcon /> },
  { to: '/admin/enquiries', label: 'Enquiries', icon: <MsgIcon /> },
  { to: '/admin/coupons', label: 'Coupons & Discounts', icon: <TagIcon /> },
  { to: '/admin/analytics', label: 'Analytics & Reports', icon: <ChartIcon /> },
  { to: '/admin/website', label: 'Website Management', icon: <GlobeIcon /> },
  { to: '/admin/settings', label: 'Settings', icon: <GearIcon /> },
];

function playChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    [587.33, 880].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.12);
      gain.gain.setValueAtTime(0.08, now + i * 0.12);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.12 + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.12);
      osc.stop(now + i * 0.12 + 0.35);
    });
  } catch {
    /* ignore audio errors */
  }
}

export default function AdminLayout() {
  const { user, loading, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const [open, setOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [soundOn, setSoundOn] = useState(() => {
    try {
      return localStorage.getItem('dora-admin-sound') !== '0';
    } catch {
      return true;
    }
  });
  const [bellOpen, setBellOpen] = useState(false);
  const [notifications, setNotifications] = useState<AdminNotif[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [pendingOrders, setPendingOrders] = useState(0);
  const [toast, setToast] = useState<AdminNotif | null>(null);
  const lastSinceRef = useRef<string>(new Date().toISOString());
  const seenIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  // Real-time Vercel-compatible order & event polling (15s interval + in-flight guard)
  useEffect(() => {
    if (!user || user.role !== 'admin') return;
    let active = true;
    let pollInFlight = false;

    async function poll(isInitial = false) {
      if (pollInFlight) return;
      if (document.hidden && !isInitial) return;
      pollInFlight = true;
      try {
        const res = await api<{
          notifications: AdminNotif[];
          unreadCount: number;
          pendingOrders: number;
          newNotifications: AdminNotif[];
          serverTime: string;
        }>(`/admin/live-feed${isInitial ? '' : `?since=${encodeURIComponent(lastSinceRef.current)}`}`);

        if (!active) return;
        setNotifications(res.notifications || []);
        setUnreadCount(res.unreadCount || 0);
        setPendingOrders(res.pendingOrders || 0);
        if (res.serverTime) lastSinceRef.current = res.serverTime;

        if (isInitial) {
          (res.notifications || []).forEach((n) => seenIdsRef.current.add(n._id));
        } else if (res.newNotifications && res.newNotifications.length > 0) {
          const fresh = res.newNotifications.filter((n) => !seenIdsRef.current.has(n._id));
          fresh.forEach((n) => seenIdsRef.current.add(n._id));
          if (fresh.length > 0) {
            setToast(fresh[0]);
            if (soundOn) playChime();
            window.dispatchEvent(new CustomEvent('dora-admin-live'));
            setTimeout(() => setToast(null), 7000);
          }
        }
      } catch {
        /* ignore transient poll error */
      } finally {
        pollInFlight = false;
      }
    }

    void poll(true);
    // Warm up core admin tabs silently so clicking any sidebar link opens instantly
    const warmTimer = window.setTimeout(() => {
      if (!active) return;
      void Promise.allSettled([
        api('/admin/products'),
        api('/categories'),
        api('/admin/orders?'),
        api('/admin/customers'),
        api('/admin/payments'),
        api('/admin/stats'),
      ]);
    }, 350);
    const id = setInterval(() => void poll(false), 15000);
    return () => {
      active = false;
      clearTimeout(warmTimer);
      clearInterval(id);
    };
  }, [user, soundOn]);

  function toggleSound() {
    const next = !soundOn;
    setSoundOn(next);
    try {
      localStorage.setItem('dora-admin-sound', next ? '1' : '0');
    } catch {
      /* ignore */
    }
  }

  async function markAllRead() {
    await api('/admin/notifications/read-all', { method: 'PUT' });
    setUnreadCount(0);
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  }

  async function openNotif(n: AdminNotif) {
    if (!n.isRead) {
      await api(`/admin/notifications/${n._id}/read`, { method: 'PUT' }).catch(() => undefined);
      setUnreadCount((c) => Math.max(0, c - 1));
      setNotifications((prev) => prev.map((x) => (x._id === n._id ? { ...x, isRead: true } : x)));
    }
    setBellOpen(false);
    setToast(null);
    if (n.link) navigate(n.link);
  }

  if (loading) return <p className="p-8 text-center text-sm">Loading Admin Dashboard...</p>;
  if (!user) return <AdminLogin />;
  if (user.role !== 'admin') return <Navigate to="/" replace />;

  return (
    <div className="admin-page">
      {mobileOpen && (
        <button
          type="button"
          aria-label="Close menu"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-50 bg-black/55 lg:hidden"
        />
      )}

      <aside className={`admin-sidebar${open ? ' open' : ''}${mobileOpen ? ' mobile-open' : ''}`}>
        <div className="admin-sidebar-head">
          {(open || mobileOpen) && (
            <img src="/images/logo/dora-logo-light.svg" alt="Healthy DORA" className="h-9 w-auto object-contain" />
          )}
          <button
            type="button"
            onClick={() => (mobileOpen ? setMobileOpen(false) : setOpen(!open))}
            aria-label={open ? 'Collapse sidebar' : 'Expand sidebar'}
            className="ml-auto grid h-10 w-10 place-items-center rounded-xl text-cream/80 transition hover:bg-white/10 hover:text-gold"
          >
            <PanelIcon />
          </button>
        </div>

        <nav className="admin-sidebar-nav" aria-label="Admin navigation">
          {menu.map((m) => (
            <NavLink
              key={m.to}
              to={m.to}
              end={m.end}
              className={({ isActive }) => `admin-nav-item${isActive ? ' active' : ''}`}
            >
              {m.icon}
              <span className="admin-nav-label flex-1">{m.label}</span>
              {m.to === '/admin/orders' && pendingOrders > 0 && (open || mobileOpen) && (
                <span className="rounded-full bg-gold px-2 py-0.5 text-[10px] font-bold text-deep">{pendingOrders}</span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center justify-between gap-1 border-t border-gold/20 pt-3">
          <Link to="/" title="Storefront" className="grid h-9 w-9 place-items-center rounded-xl text-cream/80 hover:bg-white/10 hover:text-gold">
            <StoreIcon />
          </Link>
          {(open || mobileOpen) && (
            <button
              type="button"
              onClick={logout}
              title="Logout"
              className="grid h-9 w-9 place-items-center rounded-xl text-rose-300 hover:bg-rose-500/20"
            >
              <LogoutIcon />
            </button>
          )}
        </div>
      </aside>

      <div className="admin-main">
        {/* Top Skeuomorphic Glass Bar */}
        <header className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#5b0a22]/15 bg-white/80 px-4 py-3 text-[#241a18] shadow-[8px_8px_20px_rgba(91,10,34,0.06),-6px_-6px_16px_rgba(255,255,255,0.9)] backdrop-blur-md dark:bg-[#2d0914]/85 dark:text-[#fbf2f0]">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-xl border border-[#5b0a22]/25 bg-white px-3 py-1.5 text-xs font-semibold text-[#5b0a22] lg:hidden"
            >
              ☰ Menu
            </button>
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-600/25 bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
              Live Order Sync Active
            </span>
          </div>

          <div className="relative flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleSound}
              className="rounded-xl border border-[#5b0a22]/20 bg-white/90 px-3 py-1.5 text-xs font-semibold text-[#5b0a22] shadow-sm transition hover:border-[#5b0a22]/50 dark:bg-[#3d0516] dark:text-[#f4c9c7]"
            >
              {soundOn ? '🔔 Sound On' : '🔕 Muted'}
            </button>

            <button
              type="button"
              onClick={() => setBellOpen(!bellOpen)}
              aria-label="Notification center"
              className="relative grid h-9 w-9 place-items-center rounded-xl border border-[#5b0a22]/20 bg-white/90 text-[#5b0a22] shadow-sm transition hover:border-[#5b0a22]/50 dark:bg-[#3d0516] dark:text-[#f4c9c7]"
            >
              <BellIcon />
              {unreadCount > 0 && (
                <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </button>

            {bellOpen && (
              <div className="absolute right-0 top-12 z-50 w-80 overflow-hidden rounded-2xl border border-gold/35 bg-white text-slate-900 shadow-2xl sm:w-96">
                <div className="flex items-center justify-between border-b border-slate-200 bg-[#08291d] px-4 py-3 text-cream">
                  <span className="text-xs font-bold uppercase tracking-wider text-gold">Notification Center ({unreadCount})</span>
                  <button type="button" onClick={markAllRead} className="text-[11px] font-semibold text-cream/85 hover:text-gold">
                    Mark all read
                  </button>
                </div>
                <div className="max-h-80 divide-y divide-slate-100 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <p className="p-6 text-center text-xs text-slate-500">No notifications yet.</p>
                  ) : (
                    notifications.map((n) => (
                      <button
                        key={n._id}
                        type="button"
                        onClick={() => void openNotif(n)}
                        className={`block w-full px-4 py-3 text-left transition hover:bg-cream/60 ${!n.isRead ? 'bg-emerald-50/70' : ''}`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-forest">{n.title}</span>
                          {!n.isRead && <span className="h-2 w-2 rounded-full bg-emerald-600" />}
                        </div>
                        <p className="mt-0.5 text-xs text-slate-600">{n.message}</p>
                        <p className="mt-1 text-[10px] text-slate-400">{new Date(n.createdAt).toLocaleString('en-IN')}</p>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </header>

        {/* Live Order Toast Popup */}
        {toast && (
          <div className="fixed bottom-5 right-5 z-50 w-80 rounded-2xl border border-gold bg-[#08291d] p-4 text-cream shadow-2xl">
            <div className="flex items-start justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-widest text-gold">{toast.title}</span>
              <button type="button" onClick={() => setToast(null)} className="text-xs text-cream/70 hover:text-white">
                ✕
              </button>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-cream/90">{toast.message}</p>
            <div className="mt-3 flex justify-end">
              <button
                type="button"
                onClick={() => void openNotif(toast)}
                className="rounded-full bg-gold px-4 py-1.5 text-[11px] font-bold text-deep hover:bg-[#ebd188]"
              >
                View Record →
              </button>
            </div>
          </div>
        )}

        <main>
          <Suspense
            fallback={
              <div className="mx-auto max-w-6xl py-10 text-center text-xs font-semibold text-[#5B0A22]/70">
                Loading page…
              </div>
            }
          >
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  );
}
