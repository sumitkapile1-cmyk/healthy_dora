import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Loader from '../components/Loader';
import ProductCard from '../components/ProductCard';
import { effectiveUnitPrice, ProductSummary, useCart } from '../context/Cart';
import { useWishlist } from '../context/Wishlist';
import { api } from '../services/api';
import { discountPercent, formatINR } from '../utils/helpers';

type FullProduct = ProductSummary & {
  gallery?: string[];
  storageInstructions?: string;
  allergenInfo?: string;
  nutritionInfo?: string;
};

export default function Product() {
  const { slug } = useParams();
  const { addItem } = useCart();
  const { has, toggle } = useWishlist();

  const [product, setProduct] = useState<FullProduct | null>(null);
  const [related, setRelated] = useState<ProductSummary[]>([]);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showShowcase, setShowShowcase] = useState(true);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    setQty(1);
    setShowShowcase(true);
    api<{ product: FullProduct; related: ProductSummary[] }>(`/products/${slug}`)
      .then((res) => {
        setProduct(res.product);
        setRelated(res.related || []);
      })
      .catch(() => setProduct(null))
      .finally(() => setLoading(false));
  }, [slug]);

  useEffect(() => {
    if (!showShowcase) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') setShowShowcase(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showShowcase]);

  if (loading) return <Loader />;
  if (!product) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="font-serif text-3xl text-forest">Product not found</h1>
        <Link to="/shop" className="mt-4 inline-block rounded-full bg-forest px-6 py-2.5 text-sm font-semibold text-cream">
          Browse Shop
        </Link>
      </main>
    );
  }

  const price = effectiveUnitPrice(product);
  const off = discountPercent(product.price, product.salePrice);
  const wishlisted = has(product._id);

  async function onAdd() {
    if (!product || product.stockQuantity <= 0) return;
    await addItem(product, qty);
    setAdded(true);
    setTimeout(() => setAdded(false), 1600);
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      {showShowcase && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-forest/95 backdrop-blur-md p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`${product.name} showcase`}
        >
          <button
            type="button"
            onClick={() => setShowShowcase(false)}
            aria-label="Close product animation"
            className="fixed right-4 top-4 z-50 flex h-9 w-9 items-center justify-center rounded-full border border-gold/40 bg-forest/80 text-cream transition hover:scale-110 hover:border-gold hover:bg-gold hover:text-forest"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>

          <div className="relative flex max-w-md flex-col items-center text-center animate-[fadeIn_0.5s_ease-out]">
            <div className="relative mb-6 flex h-72 w-72 sm:h-80 sm:w-80 items-center justify-center rounded-3xl border border-gold/30 bg-cream/95 p-6 shadow-[0_25px_70px_rgba(198,166,107,0.35)] transition-transform duration-700 hover:scale-105">
              <img
                src={product.mainImage}
                alt={product.name}
                className="h-full w-full object-contain drop-shadow-[0_18px_28px_rgba(23,61,48,0.28)] animate-[pulse_3.5s_ease-in-out_infinite]"
              />
            </div>
            {product.category && (
              <span className="mb-2 rounded-full border border-gold/40 bg-gold/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-widest text-gold">
                {product.category.name}
              </span>
            )}
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-cream">{product.name}</h2>
            <p className="mt-2 text-sm text-cream/80">{product.packSize} · {formatINR(price)}</p>
            <button
              type="button"
              onClick={() => setShowShowcase(false)}
              className="mt-6 rounded-full bg-gold px-7 py-2.5 text-sm font-semibold text-forest shadow-lg transition hover:bg-cream"
            >
              View Product Details
            </button>
          </div>
        </div>
      )}
      <nav className="mb-6 text-xs text-ink/65">
        <Link to="/" className="hover:text-forest">Home</Link> /{' '}
        <Link to="/shop" className="hover:text-forest">Shop</Link> /{' '}
        {product.category && (
          <>
            <Link to={`/category/${product.category.slug}`} className="hover:text-forest">
              {product.category.name}
            </Link>{' '}
            /{' '}
          </>
        )}
        <span className="font-medium text-forest">{product.name}</span>
      </nav>

      <div className="grid gap-8 rounded-3xl border border-gold/30 bg-white p-6 shadow-sm md:grid-cols-2 md:p-10">
        <div className="relative flex items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-b from-[#faf6ec] to-[#f0e8d4] p-6">
          <img
            src={product.mainImage || '/images/hero-dora.jpg'}
            alt={product.name}
            className="max-h-[420px] w-full object-contain transition duration-500 hover:scale-105"
          />
          {off > 0 && (
            <span className="absolute left-4 top-4 rounded-full bg-forest px-3 py-1 text-xs font-bold text-gold">
              Save {off}%
            </span>
          )}
        </div>

        <div className="flex flex-col">
          <div className="flex flex-wrap items-center gap-2">
            {product.category && (
              <span className="rounded-full bg-forest/10 px-3 py-1 text-xs font-semibold text-forest">
                {product.category.name}
              </span>
            )}
            {product.packSize && (
              <span className="rounded-full bg-gold/25 px-3 py-1 text-xs font-semibold text-forest">
                Net Wt. {product.packSize}
              </span>
            )}
          </div>

          <h1 className="mt-3 font-serif text-3xl font-semibold text-forest md:text-4xl">{product.name}</h1>

          <div className="mt-4 flex items-baseline gap-3">
            <span className="text-3xl font-bold text-forest">{formatINR(price)}</span>
            {off > 0 && <span className="text-base text-ink/45 line-through">{formatINR(product.price)}</span>}
            <span className="text-xs font-medium text-emerald-700">Inclusive of all taxes</span>
          </div>

          {product.description && <p className="mt-4 text-sm leading-relaxed text-ink/80">{product.description}</p>}

          {product.badges && product.badges.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {product.badges.map((b) => (
                <span key={b} className="rounded-full border border-gold/40 bg-cream px-3 py-1 text-xs font-medium text-forest">
                  ✓ {b}
                </span>
              ))}
            </div>
          )}

          {/* Qty + Actions */}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <div className="flex items-center rounded-full border border-gold/50 bg-cream px-2 py-1">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="h-8 w-8 rounded-full text-lg font-semibold text-forest hover:bg-gold/20"
                aria-label="Decrease quantity"
              >
                −
              </button>
              <span className="w-8 text-center text-sm font-bold text-forest">{qty}</span>
              <button
                type="button"
                onClick={() => setQty((q) => Math.min(product.stockQuantity || 50, q + 1))}
                className="h-8 w-8 rounded-full text-lg font-semibold text-forest hover:bg-gold/20"
                aria-label="Increase quantity"
              >
                +
              </button>
            </div>

            <button
              type="button"
              disabled={product.stockQuantity <= 0}
              onClick={onAdd}
              className={`btn-shimmer flex-1 rounded-full px-6 py-3.5 text-sm font-semibold transition active:scale-95 ${
                product.stockQuantity <= 0
                  ? 'cursor-not-allowed bg-stone-200 text-stone-500'
                  : added
                  ? 'bg-emerald-700 text-white'
                  : 'bg-forest text-cream hover:bg-deep'
              }`}
            >
              {product.stockQuantity <= 0 ? 'Out of Stock' : added ? '✓ Added to Cart' : `Add to Cart • ${formatINR(price * qty)}`}
            </button>

            <button
              type="button"
              onClick={() => toggle(product)}
              className={`rounded-full border px-4 py-3.5 text-sm font-semibold transition ${
                wishlisted ? 'border-rose-400 bg-rose-50 text-rose-600' : 'border-gold/50 text-forest hover:bg-cream'
              }`}
            >
              {wishlisted ? '♥ Saved' : '♡ Save'}
            </button>
          </div>

          {/* Info Accordion/Cards */}
          <dl className="mt-8 space-y-3 border-t border-gold/25 pt-5 text-xs">
            {product.ingredients && (
              <div className="rounded-xl bg-cream/70 p-3">
                <dt className="font-semibold uppercase tracking-wider text-forest/70">Ingredients</dt>
                <dd className="mt-1 text-sm text-ink">{product.ingredients}</dd>
              </div>
            )}
            {product.nutritionInfo && (
              <div className="rounded-xl bg-cream/70 p-3">
                <dt className="font-semibold uppercase tracking-wider text-forest/70">Nutrition Highlights</dt>
                <dd className="mt-1 text-sm text-ink">{product.nutritionInfo}</dd>
              </div>
            )}
            {product.storageInstructions && (
              <div className="rounded-xl bg-cream/70 p-3">
                <dt className="font-semibold uppercase tracking-wider text-forest/70">Storage</dt>
                <dd className="mt-1 text-sm text-ink">{product.storageInstructions}</dd>
              </div>
            )}
            {product.allergenInfo && (
              <div className="rounded-xl bg-cream/70 p-3">
                <dt className="font-semibold uppercase tracking-wider text-forest/70">Clean-Label Guarantee</dt>
                <dd className="mt-1 text-sm text-ink">{product.allergenInfo}</dd>
              </div>
            )}
          </dl>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-14">
          <h2 className="mb-6 font-serif text-2xl font-semibold text-forest">You May Also Love</h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
