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

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    setQty(1);
    api<{ product: FullProduct; related: ProductSummary[] }>(`/products/${slug}`)
      .then((res) => {
        setProduct(res.product);
        setRelated(res.related || []);
      })
      .catch(() => setProduct(null))
      .finally(() => setLoading(false));
  }, [slug]);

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
