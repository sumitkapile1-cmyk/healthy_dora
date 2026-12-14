import { useState } from 'react';
import { Link } from 'react-router-dom';
import { effectiveUnitPrice, ProductSummary, useCart } from '../context/Cart';
import { useWishlist } from '../context/Wishlist';
import { discountPercent, formatINR } from '../utils/helpers';
import { HeartIcon } from './Icons';

export default function ProductCard({ product }: { product: ProductSummary }) {
  const { addItem } = useCart();
  const { has, toggle } = useWishlist();
  const [added, setAdded] = useState(false);

  const wishlisted = has(product._id);
  const price = effectiveUnitPrice(product);
  const off = discountPercent(product.price, product.salePrice);

  async function onAdd() {
    if (product.stockQuantity <= 0) return;
    await addItem(product, 1);
    setAdded(true);
    setTimeout(() => setAdded(false), 1400);
  }

  return (
    <article className="dora-card group relative flex h-full flex-col overflow-hidden rounded-2xl border border-gold/30 bg-white">
      <div className="relative aspect-[4/5] w-full shrink-0 overflow-hidden bg-gradient-to-b from-[#FAF6EC] to-[#EFE7D4] p-3 sm:p-4">
        <Link to={`/product/${product.slug}`} className="flex h-full w-full items-center justify-center">
          <img
            src={product.mainImage || '/images/hero-dora.jpg'}
            alt={product.name}
            loading="lazy"
            className="max-h-full max-w-full rounded-xl object-contain transition-transform duration-500 group-hover:scale-105"
          />
        </Link>

        {off > 0 && (
          <span className="absolute left-3 top-3 rounded-full bg-forest px-2.5 py-1 text-[10px] font-semibold tracking-wide text-gold shadow">
            {off}% OFF
          </span>
        )}

        <button
          type="button"
          onClick={() => toggle(product)}
          aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
          className={`absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full border backdrop-blur-md transition-all duration-200 active:scale-90 sm:h-9 sm:w-9 ${
            wishlisted
              ? 'border-rose-400 bg-rose-50 text-rose-600 shadow'
              : 'border-gold/40 bg-white/90 text-forest/70 hover:text-rose-500'
          }`}
        >
          <HeartIcon className={`h-4 w-4 ${wishlisted ? 'fill-current' : ''}`} />
        </button>
      </div>

      <div className="flex flex-1 flex-col p-3.5 sm:p-4">
        <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-forest/65">
          <span className="truncate">{product.category?.name || 'Healthy DORA'}</span>
          {product.packSize && (
            <span className="shrink-0 rounded-full bg-cream px-2 py-0.5 text-[10px] font-semibold text-forest">
              {product.packSize}
            </span>
          )}
        </div>

        <Link
          to={`/product/${product.slug}`}
          className="mt-1.5 line-clamp-2 min-h-[2.6rem] font-serif text-base font-semibold leading-snug text-forest transition-colors group-hover:text-emerald-800 sm:min-h-[2.9rem] sm:text-lg"
        >
          {product.name}
        </Link>

        <div className="mt-auto pt-3">
          <div className="flex items-baseline gap-2">
            <span className="text-base font-bold text-forest sm:text-lg">{formatINR(price)}</span>
            {off > 0 && <span className="text-xs text-ink/45 line-through">{formatINR(product.price)}</span>}
          </div>

          <button
            type="button"
            disabled={product.stockQuantity <= 0}
            onClick={onAdd}
            className={`mt-3 w-full rounded-full py-2.5 text-xs font-semibold tracking-wide transition-all duration-200 active:scale-95 ${
              product.stockQuantity <= 0
                ? 'cursor-not-allowed bg-stone-200 text-stone-500'
                : added
                ? 'bg-emerald-700 text-white shadow'
                : 'btn-shimmer bg-forest text-cream hover:bg-deep'
            }`}
          >
            {product.stockQuantity <= 0 ? 'Out of Stock' : added ? '✓ Added to Cart' : 'Add to Cart'}
          </button>
        </div>
      </div>
    </article>
  );
}
