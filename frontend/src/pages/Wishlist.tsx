import { Link } from 'react-router-dom';
import ProductCard from '../components/ProductCard';
import { useWishlist } from '../context/Wishlist';

export default function Wishlist() {
  const { items } = useWishlist();

  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="font-serif text-3xl font-semibold text-forest">Your Saved Favorites</h1>
      {items.length === 0 ? (
        <div className="mt-8 rounded-3xl border border-gold/30 bg-white p-12 text-center">
          <p className="font-serif text-2xl text-forest">No saved products yet</p>
          <p className="mt-2 text-sm text-ink/65">Tap the heart icon on any DORA Naturals pouch to save it here.</p>
          <Link to="/shop" className="mt-6 inline-block rounded-full bg-forest px-6 py-3 text-sm font-semibold text-cream">
            Explore Products
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {items.map((p) => (
            <ProductCard key={p._id} product={p} />
          ))}
        </div>
      )}
    </main>
  );
}
