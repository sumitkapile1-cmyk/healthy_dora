import { Link, Navigate } from 'react-router-dom';
import Loader from '../components/Loader';
import { useAuth } from '../context/Auth';

export default function Account() {
  const { user, loading, logout } = useAuth();

  if (loading) return <Loader />;
  if (!user) return <Navigate to="/login" replace state={{ from: '/account' }} />;

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <div className="rounded-3xl bg-forest p-7 text-cream shadow-lg">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-gold">My DORA Account</p>
        <h1 className="mt-1 font-serif text-3xl font-semibold">Hello, {user.name}</h1>
        <p className="mt-1 text-sm text-cream/80">{user.email}{user.phone ? ` • ${user.phone}` : ''}</p>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <Link to="/orders" className="dora-card rounded-2xl border border-gold/30 bg-white p-5">
          <h2 className="font-serif text-xl font-semibold text-forest">My Orders</h2>
          <p className="mt-1 text-xs text-ink/65">Track deliveries &amp; past orders</p>
        </Link>
        <Link to="/addresses" className="dora-card rounded-2xl border border-gold/30 bg-white p-5">
          <h2 className="font-serif text-xl font-semibold text-forest">Saved Addresses</h2>
          <p className="mt-1 text-xs text-ink/65">Manage home &amp; office shipping</p>
        </Link>
        <Link to="/wishlist" className="dora-card rounded-2xl border border-gold/30 bg-white p-5">
          <h2 className="font-serif text-xl font-semibold text-forest">Wishlist</h2>
          <p className="mt-1 text-xs text-ink/65">Your favorite fruits &amp; powders</p>
        </Link>
      </div>

      <div className="mt-8 flex flex-wrap gap-3">
        {user.role === 'admin' && (
          <Link to="/admin" className="rounded-full border border-forest px-6 py-2.5 text-sm font-semibold text-forest hover:bg-forest hover:text-cream">
            Open Admin Dashboard
          </Link>
        )}
        <button onClick={logout} className="rounded-full bg-forest px-6 py-2.5 text-sm font-semibold text-cream hover:bg-deep">
          Log out
        </button>
      </div>
    </main>
  );
}
