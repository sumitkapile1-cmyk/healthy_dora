import { ReactNode, useEffect, useRef, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { siteConfig } from '../config';
import { useAuth } from '../context/Auth';
import { CloseIcon, GridIcon, UserIcon } from './Icons';
import './SiteSidebar.css';

// ---- छोटे SVG icons ----
function Ico({ children }: { children: ReactNode }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  );
}
const PanelIcon = () => <Ico><rect width="18" height="18" x="3" y="3" rx="2" /><path d="M9 3v18" /></Ico>;
const HomeI = () => <Ico><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><path d="M9 22V12h6v10" /></Ico>;
const BoxI = () => <Ico><path d="M21 8v8a2 2 0 0 1-1 1.73l-7 4a2 2 0 0 1-2 0l-7-4A2 2 0 0 1 3 16V8a2 2 0 0 1 1-1.73l7-4a2 2 0 0 1 2 0l7 4A2 2 0 0 1 21 8Z" /><path d="M12 22V12" /><path d="m3.3 7 8.7 5 8.7-5" /></Ico>;
const TruckI = () => <Ico><path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2" /><path d="M15 18H9" /><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14" /><circle cx="17" cy="18" r="2" /><circle cx="7" cy="18" r="2" /></Ico>;
const BookI = () => <Ico><path d="M12 7v14" /><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z" /></Ico>;
const HelpI = () => <Ico><circle cx="12" cy="12" r="10" /><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" /><path d="M12 17h.01" /></Ico>;
const ChatI = () => <Ico><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" /></Ico>;
const GearI = () => <Ico><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" /><circle cx="12" cy="12" r="3" /></Ico>;
const LogoutI = () => <Ico><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path d="m16 17 5-5-5-5" /><path d="M21 12H9" /></Ico>;
const LoginI = () => <Ico><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" /><path d="m10 17 5-5-5-5" /><path d="M15 12H3" /></Ico>;

const STORAGE_KEY = 'dora-sidebar-open';

// मोठ्या स्क्रीनवर सुरुवातीला उघडी, लहान स्क्रीनवर बंद. user ने बदलले तर ते लक्षात ठेवतो.
function initialOpen() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved !== null) return saved === '1';
  } catch {
    /* ignore */
  }
  return window.innerWidth >= 1280;
}

type Props = { mobileOpen: boolean; onMobileClose: () => void };

export default function SiteSidebar({ mobileOpen, onMobileClose }: Props) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(initialOpen); // desktop वर उघडी आहे का
  const asideRef = useRef<HTMLElement>(null);

  // Sidebar ची सुरुवात announcement bar च्या खालून (header च्या level ला).
  // Scroll केल्यावर bar गेला की sidebar आपोआप वर सरकतो.
  useEffect(() => {
    const aside = asideRef.current;
    const bar = document.querySelector('.site-main')?.firstElementChild as HTMLElement | null;
    if (!aside) return;

    let raf = 0;
    const update = () => {
      const top = bar ? Math.max(0, Math.round(bar.getBoundingClientRect().bottom)) : 0;
      aside.style.setProperty('--ss-top', `${top}px`);
    };
    const schedule = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    const ro = bar && typeof ResizeObserver !== 'undefined' ? new ResizeObserver(schedule) : null;
    if (bar && ro) ro.observe(bar);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      ro?.disconnect();
    };
  }, []);

  // पान बदलले की मोबाइल drawer बंद
  useEffect(() => {
    onMobileClose();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  // Esc दाबल्यावर मोबाइल drawer बंद
  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onMobileClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileOpen, onMobileClose]);

  function toggle() {
    if (mobileOpen) return onMobileClose();
    const next = !open;
    setOpen(next);
    try {
      localStorage.setItem(STORAGE_KEY, next ? '1' : '0');
    } catch {
      /* ignore */
    }
  }

  async function onLogout() {
    await logout();
    onMobileClose();
    navigate('/');
  }

  const whatsapp = siteConfig.social.whatsapp;
  const cls = ({ isActive }: { isActive: boolean }) => `item${isActive ? ' active' : ''}`;

  return (
    <>
      {mobileOpen && <button type="button" className="ss-backdrop" aria-label="Close menu" onClick={onMobileClose} />}

      <aside ref={asideRef} className={`site-sidebar${open ? ' is-open' : ''}${mobileOpen ? ' is-mobile-open' : ''}`} aria-label="Site menu">
        <div className="ss-profile">
          <div className="ss-who">
            <span>{siteConfig.brand}</span>
          </div>
          <button
            type="button"
            className="ss-collapse"
            aria-label={mobileOpen ? 'Close menu' : open ? 'Collapse sidebar' : 'Expand sidebar'}
            aria-expanded={mobileOpen || open}
            onClick={toggle}
          >
            {mobileOpen ? <CloseIcon className="icon" /> : <PanelIcon />}
          </button>
        </div>

        <nav className="ss-nav" aria-label="Site navigation">
          <div className="ss-group">
            {/* Account फक्त एकदा, सगळ्यात वर */}
            <NavLink to={user ? '/account' : '/login'} className={cls}>
              <UserIcon className="icon" />
              <p>Account</p>
            </NavLink>
            <NavLink to="/" end className={cls}>
              <HomeI />
              <p>Home</p>
            </NavLink>
            <NavLink to="/categories" className={cls}>
              <GridIcon className="icon" />
              <p>Categories</p>
            </NavLink>
            <NavLink to="/shop" className={cls}>
              <BoxI />
              <p>Products</p>
            </NavLink>
            <NavLink to="/bulk-orders" className={cls}>
              <TruckI />
              <p>Bulk Orders</p>
            </NavLink>
            {whatsapp && (
              <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="item">
                <ChatI />
                <p>Order on WhatsApp</p>
              </a>
            )}
            <NavLink to="/about" className={cls}>
              <BookI />
              <p>About Us</p>
            </NavLink>
            <NavLink to="/contact" className={cls}>
              <HelpI />
              <p>Help / Contact</p>
            </NavLink>
          </div>
        </nav>

        {/* सगळ्यात खाली: Settings आणि Login/Logout */}
        <div className="ss-bottom">
          <NavLink to="/settings" className={cls}>
            <GearI />
            <p>Settings</p>
          </NavLink>
          {user ? (
            <button type="button" className="item item--danger" onClick={onLogout}>
              <LogoutI />
              <p>Logout</p>
            </button>
          ) : (
            <NavLink to="/login" className={cls}>
              <LoginI />
              <p>Login</p>
            </NavLink>
          )}
        </div>
      </aside>
    </>
  );
}