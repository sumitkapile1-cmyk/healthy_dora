import { FormEvent, useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/Auth';
import { useCart } from '../context/Cart';
import { useWishlist } from '../context/Wishlist';
import { api } from '../services/api';
import { CartIcon, CloseIcon, HeartIcon, MenuIcon, SearchIcon, UserIcon } from './Icons';

function Badge({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <span className="absolute -right-2 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-gold px-1 text-[10px] font-bold text-deep shadow">
      {count}
    </span>
  );
}

type Suggestion = { _id: string; name: string; slug: string; mainImage: string; packSize?: string };

export default function Header({ onMenu }: { onMenu: () => void }) {
  const [q, setQ] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchBoxRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const { user } = useAuth();
  const { count: cartCount } = useCart();
  const { count: wishlistCount } = useWishlist();

  useEffect(() => {
    if (searchOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 60);
    } else {
      setSuggestions([]);
    }
  }, [searchOpen]);

  useEffect(() => {
    if (!searchOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSearchOpen(false);
    };
    const onOutside = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onOutside);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onOutside);
    };
  }, [searchOpen]);

  useEffect(() => {
    const term = q.trim();
    if (!searchOpen || term.length < 2) {
      setSuggestions([]);
      return;
    }
    const timer = setTimeout(() => {
      api<{ items: Suggestion[] }>(`/products?search=${encodeURIComponent(term)}&limit=5`)
        .then((res) => setSuggestions(res.items || []))
        .catch(() => setSuggestions([]));
    }, 200);
    return () => clearTimeout(timer);
  }, [q, searchOpen]);

  function onSearch(e: FormEvent) {
    e.preventDefault();
    const term = q.trim();
    if (term) {
      setSearchOpen(false);
      navigate(`/search?q=${encodeURIComponent(term)}`);
    }
  }

  const navCls = ({ isActive }: { isActive: boolean }) =>
    `relative py-1 text-xs font-medium tracking-wide transition-colors ${
      isActive ? 'text-gold after:absolute after:inset-x-0 after:-bottom-1 after:h-0.5 after:rounded-full after:bg-gold' : 'text-cream/85 hover:text-gold'
    }`;

  return (
    <header className="w-full border-b border-gold/20 bg-forest/95 text-cream shadow-lg backdrop-blur-md">
      <div className="mx-auto flex w-full max-w-[1600px] items-center justify-between gap-4 px-4 py-2.5 sm:px-6 lg:px-8">
        {/* Left: Mobile hamburger + clean transparent logo */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            aria-label="Open menu"
            onClick={onMenu}
            className="rounded-lg p-1.5 text-cream transition hover:bg-white/10 hover:text-gold md:hidden"
          >
            <MenuIcon className="h-6 w-6" />
          </button>

          <Link to="/" className="flex items-center transition hover:opacity-90" aria-label="Healthy DORA home">
            <img
              src="/images/logo/dora-logo-light.svg"
              alt="Healthy DORA"
              className="h-11 w-auto object-contain sm:h-12"
            />
          </Link>
        </div>

        {/* Center: Desktop navigation */}
        <nav className="hidden items-center gap-7 lg:flex" aria-label="Primary navigation">
          <NavLink to="/" end className={navCls}>
            Home
          </NavLink>
          <NavLink to="/categories" className={navCls}>
            Categories
          </NavLink>
          <NavLink to="/shop" className={navCls}>
            Shop
          </NavLink>
          <NavLink to="/process" className={navCls}>
            Our Process
          </NavLink>
          <NavLink to="/bulk-orders" className={navCls}>
            Bulk Orders
          </NavLink>
        </nav>

        {/* Right: Expandable search + Account + Wishlist + Cart */}
        <div className="flex items-center gap-3 sm:gap-5" ref={searchBoxRef}>
          <div className="relative flex items-center">
            {searchOpen ? (
              <form
                onSubmit={onSearch}
                role="search"
                className="flex w-48 items-center rounded-full border border-gold/50 bg-cream px-3 py-1.5 shadow-lg transition-all duration-300 sm:w-72"
              >
                <SearchIcon className="h-4 w-4 shrink-0 text-forest/70" />
                <input
                  ref={searchInputRef}
                  id="site-search"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Search mango, kiwi, powder..."
                  className="ml-2 w-full bg-transparent text-xs text-ink outline-none placeholder:text-ink/50 sm:text-sm"
                />
                {q && (
                  <button type="button" onClick={() => setQ('')} aria-label="Clear search" className="mr-1.5 text-[11px] font-medium text-ink/55 hover:text-ink">
                    Clear
                  </button>
                )}
                <button type="button" onClick={() => setSearchOpen(false)} aria-label="Close search" className="text-forest/75 hover:text-forest">
                  <CloseIcon className="h-4 w-4" />
                </button>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                aria-label="Open search"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-gold/25 bg-white/5 text-cream transition hover:border-gold hover:text-gold"
              >
                <SearchIcon className="h-4 w-4" />
              </button>
            )}

            {searchOpen && suggestions.length > 0 && (
              <div className="absolute right-0 top-12 z-50 w-72 overflow-hidden rounded-2xl border border-gold/30 bg-white text-ink shadow-2xl sm:w-80">
                {suggestions.map((s) => (
                  <Link
                    key={s._id}
                    to={`/product/${s.slug}`}
                    onClick={() => setSearchOpen(false)}
                    className="flex items-center gap-3 px-3.5 py-2.5 text-xs transition-colors hover:bg-cream"
                  >
                    <img src={s.mainImage} alt={s.name} className="h-9 w-9 rounded-lg bg-cream/60 object-contain p-0.5" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-forest">{s.name}</p>
                      {s.packSize && <p className="text-[10px] text-ink/60">{s.packSize}</p>}
                    </div>
                  </Link>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setSearchOpen(false);
                    navigate(`/search?q=${encodeURIComponent(q.trim())}`);
                  }}
                  className="w-full border-t border-gold/20 bg-cream/60 px-3.5 py-2 text-center text-xs font-semibold text-forest hover:bg-cream"
                >
                  See all results for &ldquo;{q.trim()}&rdquo;
                </button>
              </div>
            )}
          </div>

          <Link
            to={user ? '/account' : '/login'}
            aria-label={user ? 'My account' : 'Sign in'}
            className="hidden items-center gap-1.5 text-xs font-medium text-cream/90 transition hover:text-gold md:flex"
          >
            <UserIcon className="h-5 w-5" />
            <span>{user ? user.name.split(' ')[0] : 'Account'}</span>
          </Link>
          <Link to="/wishlist" aria-label="Wishlist" className="relative transition hover:text-gold">
            <HeartIcon className="h-5 w-5 sm:h-6 sm:w-6" />
            <Badge count={wishlistCount} />
          </Link>
          <Link to="/cart" aria-label="Cart" className="relative transition hover:text-gold">
            <CartIcon className="h-5 w-5 sm:h-6 sm:w-6" />
            <Badge count={cartCount} />
          </Link>
        </div>
      </div>
    </header>
  );
}
