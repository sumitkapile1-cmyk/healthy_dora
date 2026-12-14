import { ReactNode, useState } from 'react';
import { Link, Navigate, NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/Auth';
import './admin.css';

// ---- छोटे SVG icons ----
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
const BagIcon = () => <Ico><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" /><path d="M3 6h18" /><path d="M16 10a4 4 0 0 1-8 0" /></Ico>;
const MsgIcon = () => <Ico><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></Ico>;
const UsersIcon = () => <Ico><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></Ico>;
const StoreIcon = () => <Ico><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><path d="M9 22V12h6v10" /></Ico>;
const MoonIcon = () => <Ico><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" /></Ico>;
const SunIcon = () => <Ico><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" /></Ico>;
const UserIcon = () => <Ico><circle cx="12" cy="8" r="5" /><path d="M20 21a8 8 0 0 0-16 0" /></Ico>;
const LogoutIcon = () => <Ico><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path d="m16 17 5-5-5-5" /><path d="M21 12H9" /></Ico>;

// sidebar मधील menu. नवीन पान जोडायचं तर इथे एक ओळ वाढवा.
const menu = [
  { to: '/admin', label: 'Overview', icon: <DashIcon />, end: true },
  { to: '/admin/products', label: 'Products', icon: <BoxIcon /> },
  { to: '/admin/orders', label: 'Orders', icon: <BagIcon /> },
  { to: '/admin/customers', label: 'Customers', icon: <UsersIcon /> },
  { to: '/admin/enquiries', label: 'Enquiries', icon: <MsgIcon /> },
];

export default function AdminLayout() {
  const { user, loading, logout } = useAuth();
  const [open, setOpen] = useState(false); // sidebar उघडी आहे का
  const [dark, setDark] = useState(false); // dark theme चालू आहे का

  if (loading) return <p className="p-8 text-center text-sm">Loading...</p>;
  // login नसेल तर Login ला पाठवतो; login असून admin नसेल तर Home ला
  if (!user) return <Navigate to="/login" replace state={{ from: '/admin' }} />;
  if (user.role !== 'admin') return <Navigate to="/" replace />;

  return (
    <div className={`admin-page${dark ? ' dark' : ''}`}>
      <aside className={`sidebar${open ? ' open' : ''}`}>
        <div className="profile">
          <img src="/images/logo/dora-logo.svg" alt="Healthy DORA" className="h-9 w-auto rounded-lg object-contain" />
          <button
            type="button"
            className="collapse-btn"
            aria-label={open ? 'Collapse sidebar' : 'Expand sidebar'}
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            <PanelIcon />
          </button>
        </div>

        <nav aria-label="Admin navigation">
          {menu.map((m) => (
            <NavLink key={m.to} to={m.to} end={m.end} className={({ isActive }) => `item${isActive ? ' active' : ''}`}>
              {m.icon}
              <p>{m.label}</p>
            </NavLink>
          ))}
        </nav>

        <div className="actions">
          <Link to="/" className="action" aria-label="Back to store"><StoreIcon /></Link>
          <button type="button" className="action" aria-label="Toggle theme" aria-pressed={dark} onClick={() => setDark(!dark)}>
            {dark ? <SunIcon /> : <MoonIcon />}
          </button>
          <Link to="/account" className="action" aria-label="My account"><UserIcon /></Link>
          <button type="button" className="action" aria-label="Log out" onClick={logout}><LogoutIcon /></button>
        </div>
      </aside>

      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}