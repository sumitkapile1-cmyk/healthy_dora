import { FormEvent, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { siteConfig } from '../config';
import { useAuth } from '../context/Auth';
import { useCart } from '../context/Cart';
import { useWishlist } from '../context/Wishlist';
import { CartIcon, HeartIcon, MenuIcon, PinIcon, SearchIcon, UserIcon } from './Icons';

function Badge({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <span className="absolute -right-2 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-gold px-1 text-[10px] font-bold text-forest shadow">
      {count}
    </span>
  );
}

export default function Header({ onMenu }: { onMenu: () => void }) {
  const [q, setQ] = useState('');
  const navigate = useNavigate();
  const { user } = useAuth();
  const { count: cartCount } = useCart();
  const { count: wishlistCount } = useWishlist();

  function onSearch(e: FormEvent) {
    e.preventDefault();
    const term = q.trim();
    if (term) navigate(`/search?q=${encodeURIComponent(term)}`);
  }

  return (
    <header className="sticky top-0 z-40 rounded-b-3xl bg-forest/95 text-cream shadow-lg backdrop-blur-md md:rounded-none">
      <div className="mx-auto max-w-6xl px-4 pb-3.5 pt-3">
        <div className="flex items-center gap-3">
          <button aria-label="Open menu" onClick={onMenu} className="md:hidden">
            <MenuIcon className="h-6 w-6" />
          </button>

          <Link to="/" className="leading-none" aria-label="DORA Naturals home">
            <span className="block font-serif text-2xl font-semibold tracking-wide text-cream">DORA</span>
            <span className="block text-[8px] tracking-[0.3em] text-gold">NATURALS</span>
          </Link>

          <div className="hidden min-w-0 items-center gap-1.5 pl-4 text-xs sm:flex">
            <PinIcon className="h-4 w-4 shrink-0 text-gold" />
            <div className="min-w-0 leading-tight">
              <span className="block text-cream/65">Deliver to</span>
              <span className="block truncate font-medium">{siteConfig.location}</span>
            </div>
          </div>

          <nav className="ml-6 hidden items-center gap-5 text-xs font-medium tracking-wide lg:flex" aria-label="Top navigation">
            <NavLink to="/shop" className={({ isActive }) => (isActive ? 'text-gold' : 'text-cream/85 hover:text-gold')}>
              Shop All
            </NavLink>
            <NavLink
              to="/category/dehydrated-fruits"
              className={({ isActive }) => (isActive ? 'text-gold' : 'text-cream/85 hover:text-gold')}
            >
              Dehydrated Fruits
            </NavLink>
            <NavLink
              to="/category/fruit-powders"
              className={({ isActive }) => (isActive ? 'text-gold' : 'text-cream/85 hover:text-gold')}
            >
              Powders
            </NavLink>
            <NavLink to="/process" className={({ isActive }) => (isActive ? 'text-gold' : 'text-cream/85 hover:text-gold')}>
              Our Process
            </NavLink>
            <NavLink to="/bulk-orders" className={({ isActive }) => (isActive ? 'text-gold' : 'text-cream/85 hover:text-gold')}>
              Bulk Orders
            </NavLink>
          </nav>

          <div className="ml-auto flex items-center gap-4">
            <Link
              to={user ? '/account' : '/login'}
              aria-label={user ? 'My account' : 'Sign in'}
              className="hidden items-center gap-1.5 text-xs font-medium text-cream/90 hover:text-gold md:flex"
            >
              <UserIcon className="h-5 w-5" />
              <span>{user ? user.name.split(' ')[0] : 'Sign In'}</span>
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

        <form onSubmit={onSearch} role="search" className="mt-3 flex items-center rounded-full bg-cream px-4 py-2">
          <SearchIcon className="h-4 w-4 shrink-0 text-ink/60" />
          <label htmlFor="site-search" className="sr-only">
            Search products
          </label>
          <input
            id="site-search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search dehydrated mango, kiwi, tomato powder, moringa..."
            className="ml-2 w-full bg-transparent text-sm text-ink outline-none placeholder:text-ink/50"
          />
        </form>
      </div>
    </header>
  );
}
