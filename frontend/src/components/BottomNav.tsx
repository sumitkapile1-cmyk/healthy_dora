import { useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useCart } from '../context/Cart';
import { CartIcon, GridIcon, HomeIcon, SearchIcon, UserIcon } from './Icons';
import './BottomNav.css';

const tabs = [
  { to: '/', label: 'Home', Icon: HomeIcon },
  { to: '/search', label: 'Search', Icon: SearchIcon },
  { to: '/cart', label: 'Cart', Icon: CartIcon },
  { to: '/categories', label: 'Categories', Icon: GridIcon },
  { to: '/account', label: 'Account', Icon: UserIcon },
];

function indexForPath(path: string) {
  if (path === '/') return 0;
  return tabs.findIndex((t, i) => i > 0 && (path === t.to || path.startsWith(`${t.to}/`)));
}

const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));

export default function BottomNav() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { count: cartCount } = useCart();
  const barRef = useRef<HTMLElement>(null);
  const drag = useRef<{ startX: number; startLeft: number; left: number } | null>(null);
  const [dragLeft, setDragLeft] = useState<number | null>(null);

  const active = indexForPath(pathname);
  const dragging = dragLeft !== null;
  const slot = () => (barRef.current?.offsetWidth ?? 0) / tabs.length;

  const hover = dragging ? clamp(Math.round(dragLeft / slot()), 0, tabs.length - 1) : active;
  const shown = hover >= 0 ? hover : 0;
  const BubbleIcon = tabs[shown].Icon;
  const left = dragging ? `${dragLeft}px` : `${Math.max(active, 0) * (100 / tabs.length)}%`;

  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    if (active < 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const startLeft = active * slot();
    drag.current = { startX: e.clientX, startLeft, left: startLeft };
    setDragLeft(startLeft);
  };

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    const bar = barRef.current?.offsetWidth ?? 0;
    d.left = clamp(d.startLeft + e.clientX - d.startX, 0, bar - slot());
    setDragLeft(d.left);
  };

  const onUp = () => {
    const d = drag.current;
    if (!d) return;
    drag.current = null;
    setDragLeft(null);
    const idx = clamp(Math.round(d.left / slot()), 0, tabs.length - 1);
    if (idx !== active) navigate(tabs[idx].to);
  };

  const badge = cartCount > 0 && <span className="bnav__badge">{cartCount}</span>;

  return (
    <div className="bnav">
      <nav ref={barRef} className="bnav__bar" aria-label="Main">
        <div className={`bnav__slider${dragging ? ' is-dragging' : ''}${active < 0 ? ' is-hidden' : ''}`} style={{ left }}>
          <svg className="bnav__notch" viewBox="0 0 92 34" preserveAspectRatio="none" aria-hidden="true">
            <path className="bnav__notch-fill" d="M 0 0 C 22 0, 24 34, 46 34 C 68 34, 70 0, 92 0 Z" />
            <path d="M 0 0 C 22 0, 24 34, 46 34 C 68 34, 70 0, 92 0" fill="none" className="bnav__notch-line" />
          </svg>
          <div
            className="bnav__bubble"
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
          >
            <span key={shown} className="bnav__bubble-icon">
              <BubbleIcon />
            </span>
            {shown === 2 && badge}
          </div>
        </div>

        <ul className="bnav__tabs">
          {tabs.map((t, i) => (
            <li key={t.to}>
              <Link
                to={t.to}
                aria-label={t.label}
                aria-current={i === active ? 'page' : undefined}
                data-tooltip={t.label}
                className={`bnav__tab${i === active ? ' is-active' : ''}`}
              >
                <t.Icon />
                <span className="bnav__label">{t.label}</span>
                {i === 2 && badge}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
