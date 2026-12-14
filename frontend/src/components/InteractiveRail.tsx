import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { effectiveUnitPrice, ProductSummary, useCart } from '../context/Cart';
import { formatINR } from '../utils/helpers';
import './InteractiveRail.css';

type CategoryItem = { _id: string; name: string; slug: string };

export default function InteractiveRail({
  products,
  categories,
}: {
  products: ProductSummary[];
  categories: CategoryItem[];
}) {
  const { addItem } = useCart();
  const trackRef = useRef<HTMLDivElement>(null);
  const [activeCat, setActiveCat] = useState<string>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [addedId, setAddedId] = useState<string | null>(null);
  const [paused, setPaused] = useState(false);

  const visible = useMemo(() => {
    if (activeCat === 'all') return products;
    return products.filter((p) => p.category?.slug === activeCat);
  }, [products, activeCat]);

  const marqueeItems = useMemo(() => (visible.length > 1 ? [...visible, ...visible] : visible), [visible]);

  useEffect(() => {
    if (visible.length > 0 && !visible.some((p) => p._id === selectedId)) {
      setSelectedId(visible[0]._id);
    }
  }, [visible, selectedId]);

  // Continuous slow right-to-left infinite marquee unless paused or reduced-motion
  useEffect(() => {
    if (paused || visible.length <= 1) return;
    const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    let raf = 0;
    let last = performance.now();
    const pxPerSec = 36; // slow, luxury right-to-left glide

    const step = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const el = trackRef.current;
      if (el) {
        const half = el.scrollWidth / 2;
        if (half > 0) {
          el.scrollLeft += pxPerSec * dt;
          if (el.scrollLeft >= half) {
            el.scrollLeft -= half;
          }
        }
      }
      raf = requestAnimationFrame(step);
    };

    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [paused, visible.length]);

  function scrollRail(dir: -1 | 1) {
    const el = trackRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * 260, behavior: 'smooth' });
  }

  async function onQuickAdd(p: ProductSummary) {
    await addItem(p, 1);
    setAddedId(p._id);
    setTimeout(() => setAddedId(null), 1300);
  }

  const activeProduct = visible.find((p) => p._id === selectedId) || visible[0];

  return (
    <section
      className="mx-auto max-w-6xl px-4 py-12"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.26em] text-forest/70">
            Interactive Showcase Rail
          </p>
          <h2 className="mt-1 font-serif text-3xl font-semibold text-forest md:text-4xl">
            Slide Through Pure Harvests
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveCat('all')}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-all ${
              activeCat === 'all'
                ? 'bg-forest text-gold shadow'
                : 'border border-gold/40 bg-white text-forest hover:bg-gold/15'
            }`}
          >
            All ({products.length})
          </button>
          {categories.map((c) => (
            <button
              key={c._id}
              type="button"
              onClick={() => setActiveCat(c.slug)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-all ${
                activeCat === c.slug
                  ? 'bg-forest text-gold shadow'
                  : 'border border-gold/40 bg-white text-forest hover:bg-gold/15'
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>
      </div>

      <div className="rail-stage">
        <div className="flex items-center justify-between px-6">
          <span className="text-xs font-medium tracking-[0.2em] text-gold/85 uppercase">
            Hover or slide any pouch along the rail
          </span>
          <div className="flex items-center gap-2">
            <button type="button" className="rail-nav-btn" aria-label="Scroll left" onClick={() => scrollRail(-1)}>
              ←
            </button>
            <button type="button" className="rail-nav-btn" aria-label="Scroll right" onClick={() => scrollRail(1)}>
              →
            </button>
          </div>
        </div>

        <div className="rail-bar" aria-hidden="true" />

        <div
          ref={trackRef}
          className="rail-track"
          onTouchStart={() => setPaused(true)}
          onTouchEnd={() => setPaused(false)}
        >
          {marqueeItems.map((p, idx) => {
            const price = effectiveUnitPrice(p);
            const isSelected = p._id === activeProduct?._id;
            return (
              <div
                key={`${p._id}-${idx}`}
                className={`rail-hanger${isSelected ? ' is-active' : ''}`}
                onMouseEnter={() => setSelectedId(p._id)}
                onClick={() => setSelectedId(p._id)}
              >
                {/* Gold hanger hook connecting pouch to the rail */}
                <svg className="rail-hook" viewBox="0 0 36 36" fill="none" aria-hidden="true">
                  <path
                    d="M18 2v9c0 3 5 4 5 8a5 5 0 0 1-10 0"
                    stroke="#D7B866"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                  <circle cx="18" cy="27" r="3.5" fill="#D7B866" />
                </svg>

                <div className="rail-pouch-card">
                  <Link to={`/product/${p.slug}`} className="block">
                    <div className="rail-img-wrap">
                      <img src={p.mainImage || '/images/hero-dora.jpg'} alt={p.name} loading="lazy" />
                    </div>
                  </Link>

                  <div className="mt-3 text-left text-cream">
                    <div className="flex items-center justify-between gap-2 text-[10px] text-gold/90">
                      <span className="truncate uppercase tracking-wider">{p.category?.name}</span>
                      {p.packSize && <span>{p.packSize}</span>}
                    </div>
                    <Link
                      to={`/product/${p.slug}`}
                      className="mt-1 block truncate font-serif text-base font-semibold text-white hover:text-gold"
                    >
                      {p.name}
                    </Link>

                    <div className="mt-2 flex items-center justify-between gap-2">
                      <div>
                        <span className="text-sm font-bold text-gold">{formatINR(price)}</span>
                        {p.salePrice && p.salePrice < p.price && (
                          <span className="ml-1.5 text-[11px] text-cream/45 line-through">{formatINR(p.price)}</span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          void onQuickAdd(p);
                        }}
                        className="rounded-full bg-gold px-3 py-1 text-[11px] font-bold text-forest transition hover:bg-[#ebd188] active:scale-95"
                      >
                        {addedId === p._id ? 'Added ✓' : '+ Bag'}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {activeProduct && (
          <div className="mx-6 mt-4 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-gold/25 bg-black/25 px-5 py-3.5 text-cream backdrop-blur-md">
            <div className="min-w-0">
              <p className="text-[11px] uppercase tracking-[0.2em] text-gold">Now Highlighting</p>
              <p className="truncate font-serif text-lg font-medium text-white">
                {activeProduct.name} — <span className="text-gold">{activeProduct.packSize}</span>
              </p>
              {activeProduct.ingredients && (
                <p className="truncate text-xs text-cream/70">{activeProduct.ingredients}</p>
              )}
            </div>
            <Link
              to={`/product/${activeProduct.slug}`}
              className="btn-shimmer shrink-0 rounded-full border border-gold/60 bg-gold/15 px-5 py-2 text-xs font-semibold text-gold transition hover:bg-gold hover:text-forest"
            >
              View Product →
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
