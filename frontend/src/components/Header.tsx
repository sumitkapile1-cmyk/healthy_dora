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
    <span className="absolute -right-2 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-gold px-1 text-[10px] font-bold text-forest shadow">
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

  return (
    <header className="sticky top-0 z-40 rounded-b-3xl bg-forest/95 text-cream shadow-lg backdrop-blur-md md:rounded-none">
      <div className="mx-auto max-w-6xl px-4 py-3">
        <div className="flex items-center gap-3">
          <button aria-label="Open menu" onClick={onMenu} className="md:hidden">
            <MenuIcon className="h-6 w-6" />
          </button>

          <Link to="/" className="flex items-center gap-2.5 leading-none" aria-label="Healthy DORA home">
            <img
              src="/images/logo/dora-logo.svg"
              alt="Healthy DORA"
              className="h-10 w-auto rounded-lg border border-gold/35 object-contain shadow-sm"
            />
          </Link>

          <nav className="ml-6 hidden items-center gap-6 text-xs font-medium tracking-wide lg:flex" aria-label="Top navigation">
            <NavLink to="/" end className={({ isActive }) => (isActive ? 'text-gold' : 'text-cream/85 hover:text-gold transition-colors')}>
              Home
            </NavLink>
            <NavLink to="/categories" className={({ isActive }) => (isActive ? 'text-gold' : 'text-cream/85 hover:text-gold transition-colors')}>
              Categories
            </NavLink>
            <NavLink to="/process" className={({ isActive }) => (isActive ? 'text-gold' : 'text-cream/85 hover:text-gold transition-colors')}>
              Our Process
            </NavLink>
            <NavLink to="/bulk-orders" className={({ isActive }) => (isActive ? 'text-gold' : 'text-cream/85 hover:text-gold transition-colors')}>
              Bulk Orders
            </NavLink>
          </nav>

          <div className="ml-auto flex items-center gap-3 sm:gap-4" ref={searchBoxRef}>
            {/* Expandable compact search */}
            <div className="relative flex items-center">
              {searchOpen ? (
                <form
                  onSubmit={onSearch}
                  role="search"
                  className="flex items-center rounded-full border border-gold/40 bg-cream px-3 py-1.5 shadow-lg transition-all duration-300 w-52 sm:w-72"
                >
                  <SearchIcon className="h-4 w-4 shrink-0 text-forest/65" />
                  <input
                    ref={searchInputRef}
                    id="site-search"
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    placeholder="Search mango, kiwi, powder..."
                    className="ml-2 w-full bg-transparent text-xs sm:text-sm text-ink outline-none placeholder:text-ink/50"
                  />
                  {q && (
                    <button type="button" onClick={() => setQ('')} aria-label="Clear search" className="mr-1 text-xs text-ink/50 hover:text-ink">
                      Clear
                    </button>
                  )}
                  <button type="button" onClick={() => setSearchOpen(false)} aria-label="Close search" className="text-forest/70 hover:text-forest">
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
                <div className="absolute right-0 top-11 z-50 w-72 sm:w-80 overflow-hidden rounded-2xl border border-gold/30 bg-white text-ink shadow-2xl">
                  {suggestions.map((s) => (
                    <Link
                      key={s._id}
                      to={`/product/${s.slug}`}
                      onClick={() => setSearchOpen(false)}
                      className="flex items-center gap-3 px-3.5 py-2.5 text-xs hover:bg-cream transition-colors"
                    >
                      <img src={s.mainImage} alt={s.name} className="h-9 w-9 rounded-lg object-contain bg-cream/60 p-0.5" />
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
                    className="w-full border-t border-gold/20 bg-cream/50 px-3.5 py-2 text-center text-xs font-semibold text-forest hover:bg-cream"
                  >
                    See all results for "{q.trim()}"
                  </button>
                </div>
              )}
            </div>

            <Link
              to={user ? '/account' : '/login'}
              aria-label={user ? 'My account' : 'Sign in'}
              className="hidden items-center gap-1.5 text-xs font-medium text-cream/90 hover:text-gold md:flex"
            >
              <UserIcon className="h-5 w-5" />
              <span>{user ? user.name.split(' ')[0] : 'Account'}</span>
            </Link>
            <Link to="/wishlist" aria-label="Wishlist" className="relative transition hover:text-gold">
              <HeartIcon className="h-6 w-6" />
              <Badge count={wishlistCount} />
            </Link>
            <Link to="/cart" aria-label="Cart" className="relative transition hover:text-gold">
              <CartIcon className="h-6 w-6" />
              <Badge count={cartCount} />
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
}
