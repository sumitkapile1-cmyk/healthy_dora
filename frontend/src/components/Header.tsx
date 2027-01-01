import { FormEvent, useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/Auth';
import { ProductSummary, useCart } from '../context/Cart';
import { useWishlist } from '../context/Wishlist';
import { api } from '../services/api';
import { CartIcon, CloseIcon, HeartIcon, MenuIcon, SearchIcon, UserIcon } from './Icons';
import InteractiveRail from './InteractiveRail';

function Badge({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <span className="absolute -right-2 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-gold px-1 text-[10px] font-bold text-deep shadow">
      {count}
    </span>
  );
}

type CategoryItem = { _id: string; name: string; slug: string };
const POPULAR_SEARCHES = ['Mango', 'Kiwi', 'Orange', 'Banana Powder', 'Garlic Powder', 'Tomato Powder', 'Moringa'];

export default function Header({ onMenu }: { onMenu: () => void }) {
  const [q, setQ] = useState('');
  const [debouncedQ, setDebouncedQ] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [catalogLoaded, setCatalogLoaded] = useState(false);
  const [allProducts, setAllProducts] = useState<ProductSummary[]>([]);
  const [allCategories, setAllCategories] = useState<CategoryItem[]>([]);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const { user } = useAuth();
  const { count: cartCount } = useCart();
  const { count: wishlistCount } = useWishlist();

  useEffect(() => {
    if (!searchOpen) return;
    setTimeout(() => searchInputRef.current?.focus(), 60);
    if (!catalogLoaded) {
      Promise.all([
        api<{ items: ProductSummary[] }>('/products?limit=48&sort=featured'),
        api<{ categories: CategoryItem[] }>('/categories'),
      ])
        .then(([pRes, cRes]) => {
          setAllProducts(pRes.items || []);
          setAllCategories(cRes.categories || []);
          setCatalogLoaded(true);
        })
        .catch(() => undefined);
    }
  }, [searchOpen, catalogLoaded]);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQ(q), 180);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    if (!searchOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSearchOpen(false);
    };
    const onOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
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

  function onSearch(e: FormEvent) {
    e.preventDefault();
    const term = q.trim();
    if (term) {
      setSearchOpen(false);
      navigate(`/search?q=${encodeURIComponent(term)}`);
    }
  }

  const navCls = ({ isActive }: { isActive: boolean }) =>
    `rounded-full px-4 py-1.5 text-xs font-semibold tracking-wide transition-all ${
      isActive ? 'bg-white text-forest shadow-sm' : 'text-cream/90 hover:bg-white/10 hover:text-white'
    }`;

  return (
    <div ref={wrapperRef} className="relative w-full bg-cream/90 px-2 pt-2 backdrop-blur-md sm:px-4 sm:pt-3">
      <header className="mx-auto w-full max-w-[1540px] rounded-full border border-white/15 bg-gradient-to-r from-deep via-forest to-botanical text-cream shadow-[0_14px_34px_-10px_rgba(91,10,34,0.45)]">
        <div className="flex w-full items-center justify-between gap-4 px-4 py-2 sm:px-6">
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
              <img src="/images/logo/dora-logo-light.svg" alt="Healthy DORA" className="h-11 w-auto object-contain sm:h-12" />
            </Link>
          </div>

          <nav className="hidden items-center gap-7 lg:flex" aria-label="Primary navigation">
            <NavLink to="/" end className={navCls}>Home</NavLink>
            <NavLink to="/categories" className={navCls}>Categories</NavLink>
            <NavLink to="/shop" className={navCls}>Shop</NavLink>
            <NavLink to="/process" className={navCls}>Our Process</NavLink>
            <NavLink to="/bulk-orders" className={navCls}>Bulk Orders</NavLink>
          </nav>

          <div className="flex items-center gap-3 sm:gap-5">
            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              aria-label={searchOpen ? 'Close search panel' : 'Open search panel'}
              aria-expanded={searchOpen}
              className={`flex h-9 w-9 items-center justify-center rounded-full border transition ${
                searchOpen ? 'border-gold bg-gold text-deep' : 'border-gold/25 bg-white/5 text-cream hover:border-gold hover:text-gold'
              }`}
            >
              {searchOpen ? <CloseIcon className="h-4 w-4" /> : <SearchIcon className="h-4 w-4" />}
            </button>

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
            <Link to="/cart" aria-label="Cart" className="relative transition hover:text-champagne">
              <CartIcon className="h-5 w-5 sm:h-6 sm:w-6" />
              <Badge count={cartCount} />
            </Link>
            <Link
              to="/shop"
              className="hidden rounded-full bg-white px-4 py-1.5 text-xs font-bold text-forest shadow-sm transition hover:bg-champagne sm:inline-flex"
            >
              Buy Now →
            </Link>
          </div>
        </div>
      </header>

      {/* Full-Width Smart Search Panel with Embedded 3D Carousel */}
      {searchOpen && (
        <div
          className="absolute inset-x-0 top-full z-50 max-h-[82vh] overflow-y-auto border-b border-gold/35 bg-cream/98 px-4 py-5 shadow-2xl backdrop-blur-md sm:px-6"
          role="dialog"
          aria-label="Smart product search"
        >
          <div className="mx-auto max-w-6xl space-y-4">
            <form onSubmit={onSearch} role="search" className="flex items-center gap-2 rounded-full border-2 border-forest/25 bg-white px-4 py-2.5 shadow-sm focus-within:border-gold">
              <SearchIcon className="h-5 w-5 shrink-0 text-forest/70" />
              <input
                ref={searchInputRef}
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search mango, kiwi, orange, banana powder, garlic powder, moringa..."
                className="w-full bg-transparent text-sm text-ink outline-none placeholder:text-ink/45 sm:text-base"
              />
              {q && (
                <button type="button" onClick={() => setQ('')} className="rounded-full px-3 py-1 text-xs font-semibold text-forest/70 hover:bg-cream">
                  Clear
                </button>
              )}
              <button type="submit" className="shrink-0 rounded-full bg-forest px-5 py-1.5 text-xs font-semibold text-gold hover:bg-deep">
                Search
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold text-forest/70">Popular:</span>
              {POPULAR_SEARCHES.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => setQ(term)}
                  className="rounded-full border border-gold/40 bg-white px-3 py-1 text-[11px] font-medium text-forest transition hover:border-gold hover:bg-gold/15"
                >
                  {term}
                </button>
              ))}
              {allCategories.map((c) => (
                <Link
                  key={c._id}
                  to={`/category/${c.slug}`}
                  onClick={() => setSearchOpen(false)}
                  className="rounded-full bg-forest/10 px-3 py-1 text-[11px] font-semibold text-forest hover:bg-forest hover:text-gold"
                >
                  {c.name}
                </Link>
              ))}
            </div>

            <InteractiveRail
              products={allProducts}
              categories={allCategories}
              searchQuery={debouncedQ}
              compact
              onSelectProduct={() => setSearchOpen(false)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
