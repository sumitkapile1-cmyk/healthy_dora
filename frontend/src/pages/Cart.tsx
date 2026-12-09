import { Link } from 'react-router-dom';
import { effectiveUnitPrice, useCart } from '../context/Cart';
import { formatINR } from '../utils/helpers';

const FREE_SHIP = 999;

export default function Cart() {
  const { items, subtotal, updateQty, removeItem, clearCart } = useCart();

  const remainingForFree = Math.max(0, FREE_SHIP - subtotal);
  const progressPct = Math.min(100, Math.round((subtotal / FREE_SHIP) * 100));
  const shippingFee = subtotal === 0 || subtotal >= FREE_SHIP ? 0 : 69;

  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <div className="flex items-center justify-between">
        <h1 className="font-serif text-3xl font-semibold text-forest">Your Shopping Bag</h1>
        {items.length > 0 && (
          <button type="button" onClick={clearCart} className="text-xs font-semibold text-rose-700 hover:underline">
            Clear Bag
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="mt-8 rounded-3xl border border-gold/30 bg-white p-12 text-center">
          <p className="font-serif text-2xl text-forest">Your bag is empty</p>
          <p className="mt-2 text-sm text-ink/65">Explore our dehydrated fruits and superfood powders to fill your pantry.</p>
          <Link to="/shop" className="btn-shimmer mt-6 inline-block rounded-full bg-forest px-7 py-3 text-sm font-semibold text-cream">
            Start Shopping
          </Link>
        </div>
      ) : (
        <div className="mt-6 grid gap-8 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            {/* Free shipping progress */}
            <div className="rounded-2xl border border-gold/35 bg-white p-4">
              <p className="text-xs font-medium text-forest">
                {remainingForFree === 0
                  ? '🎉 You unlocked FREE Pan-India Delivery!'
                  : `Add ${formatINR(remainingForFree)} more to unlock FREE delivery`}
              </p>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-cream">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-forest to-gold transition-all duration-500"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            {items.map(({ product, quantity }) => {
              const unit = effectiveUnitPrice(product);
              return (
                <div
                  key={product._id}
                  className="flex items-center gap-4 rounded-2xl border border-gold/30 bg-white p-4 shadow-sm"
                >
                  <Link to={`/product/${product.slug}`} className="h-24 w-20 shrink-0 rounded-xl bg-cream p-1.5">
                    <img
                      src={product.mainImage || '/images/hero-dora.jpg'}
                      alt={product.name}
                      className="h-full w-full object-contain"
                    />
                  </Link>

                  <div className="min-w-0 flex-1">
                    <Link to={`/product/${product.slug}`} className="font-serif text-lg font-semibold text-forest hover:underline">
                      {product.name}
                    </Link>
                    {product.packSize && <p className="text-xs text-ink/60">Pack: {product.packSize}</p>}
                    <p className="mt-1 text-sm font-bold text-forest">{formatINR(unit)}</p>
                  </div>

                  <div className="flex flex-col items-end gap-2">
                    <div className="flex items-center rounded-full border border-gold/50 bg-cream px-1.5 py-0.5">
                      <button
                        type="button"
                        onClick={() => updateQty(product._id, quantity - 1)}
                        className="h-7 w-7 rounded-full font-bold text-forest hover:bg-gold/25"
                        aria-label="Decrease"
                      >
                        −
                      </button>
                      <span className="w-7 text-center text-xs font-bold">{quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateQty(product._id, quantity + 1)}
                        className="h-7 w-7 rounded-full font-bold text-forest hover:bg-gold/25"
                        aria-label="Increase"
                      >
                        +
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(product._id)}
                      className="text-xs text-rose-700 hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <aside className="h-fit rounded-3xl border border-gold/40 bg-white p-6 shadow-sm">
            <h2 className="font-serif text-xl font-semibold text-forest">Order Summary</h2>
            <dl className="mt-4 space-y-2.5 text-sm">
              <div className="flex justify-between">
                <dt className="text-ink/70">Subtotal</dt>
                <dd className="font-semibold">{formatINR(subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ink/70">Shipping</dt>
                <dd className="font-semibold text-emerald-700">{shippingFee === 0 ? 'FREE' : formatINR(shippingFee)}</dd>
              </div>
              <div className="flex justify-between border-t border-gold/30 pt-3 text-base font-bold text-forest">
                <dt>Total</dt>
                <dd>{formatINR(subtotal + shippingFee)}</dd>
              </div>
            </dl>
            <p className="mt-3 text-[11px] text-ink/60">Have a coupon like DORA10 or FRESH100? Apply it on the next step.</p>
            <Link
              to="/checkout"
              className="btn-shimmer mt-5 block w-full rounded-full bg-forest py-3.5 text-center text-sm font-semibold text-cream hover:bg-deep"
            >
              Proceed to Checkout →
            </Link>
          </aside>
        </div>
      )}
    </main>
  );
}
