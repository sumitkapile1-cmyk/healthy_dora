import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { effectiveUnitPrice, ProductSummary, useCart } from '../context/Cart';
import { formatINR } from '../utils/helpers';
import './InteractiveRail.css';

type CategoryItem = { _id: string; name: string; slug: string };

export default function InteractiveRail({
  products,
  categories,
  searchQuery = '',
  compact = false,
  onSelectProduct,
}: {
  products: ProductSummary[];
  categories: CategoryItem[];
  searchQuery?: string;
  compact?: boolean;
  onSelectProduct?: () => void;
}) {
  const { addItem } = useCart();
  const [activeCat, setActiveCat] = useState<string>('all');
  const [offset, setOffset] = useState(0);
  const [addedId, setAddedId] = useState<string | null>(null);
  const [radiusX, setRadiusX] = useState(520);
  const [isMobile, setIsMobile] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const touchX = useRef<number | null>(null);

  const visible = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (activeCat !== 'all' && p.category?.slug !== activeCat) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        (p.category?.name || '').toLowerCase().includes(q) ||
        (p.ingredients || '').toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q) ||
        (p.packSize || '').toLowerCase().includes(q)
      );
    });
  }, [products, activeCat, searchQuery]);

  // Pad ring up to at least 7 slots so circular orbit stays full with no blank gaps
  const ring = useMemo(() => {
    if (visible.length === 0) return [];
    const items: ProductSummary[] = [];
    while (items.length < Math.max(7, visible.length)) {
      items.push(...visible);
    }
    return items.slice(0, Math.max(7, visible.length));
  }, [visible]);

  useEffect(() => {
    setOffset(0);
  }, [activeCat, products.length]);

  // Adapt horizontal orbital radius to viewport width cleanly
  useEffect(() => {
    const updateWidth = () => {
      const w = stageRef.current?.clientWidth ?? window.innerWidth;
      const mobile = window.innerWidth < 640;
      setIsMobile(mobile);
      setRadiusX(mobile ? 215 : w < 1024 ? 420 : 540);
    };
    updateWidth();
    window.addEventListener('resize', updateWidth);
    return () => window.removeEventListener('resize', updateWidth);
  }, []);

  // Continuous infinite RIGHT -> LEFT 3D orbital motion (NEVER pauses on hover)
  useEffect(() => {
    if (ring.length <= 1) return;
    const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    let raf = 0;
    let last = performance.now();
    const itemsPerSecond = 0.24; // slow, luxury right-to-left rotation

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      setOffset((prev) => (prev + itemsPerSecond * dt) % ring.length);
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [ring.length]);

  function stepOrbit(delta: number) {
    if (ring.length <= 1) return;
    setOffset((prev) => ((prev + delta) % ring.length + ring.length) % ring.length);
  }

  async function onQuickAdd(p: ProductSummary) {
    await addItem(p, 1);
    setAddedId(p._id);
    setTimeout(() => setAddedId(null), 1300);
  }

  if (visible.length === 0) {
    return (
      <div className="rounded-3xl border border-gold/30 bg-forest/95 p-8 text-center text-cream">
        <p className="font-serif text-xl text-gold">No products found. Try another search.</p>
      </div>
    );
  }

  const centerIdx = ((Math.round(offset) % ring.length) + ring.length) % ring.length;
  const activeProduct = ring[centerIdx];
  const maxArc = isMobile ? 1.35 : 3.1;

  return (
    <section className={compact ? 'w-full' : 'mx-auto max-w-6xl px-4 py-12'} aria-label="3D Product Showcase">
      {!compact && (
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.26em] text-forest/70">
              3D Orbital Product Showcase
            </p>
            <h2 className="mt-1 font-serif text-3xl font-semibold text-forest md:text-4xl">
              Experience Pure Harvests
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
      )}

      <div ref={stageRef} className="orbit-stage">
        <div className="flex items-center justify-between px-6">
          <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-gold/85">
            Continuous 3D Harvest Orbit
          </span>
          <div className="flex items-center gap-2">
            <button type="button" className="orbit-nav-btn" aria-label="Previous product" onClick={() => stepOrbit(-1)}>
              ←
            </button>
            <button type="button" className="orbit-nav-btn" aria-label="Next product" onClick={() => stepOrbit(1)}>
              →
            </button>
          </div>
        </div>

        <div
          className="orbit-viewport"
          onTouchStart={(e) => {
            touchX.current = e.touches[0].clientX;
          }}
          onTouchEnd={(e) => {
            if (touchX.current === null) return;
            const dx = e.changedTouches[0].clientX - touchX.current;
            touchX.current = null;
            if (Math.abs(dx) > 36) stepOrbit(dx < 0 ? 1 : -1);
          }}
        >
          {ring.map((p, i) => {
            // Signed shortest circular distance from center in [-ring.length/2, +ring.length/2)
            let d = i - offset;
            while (d > ring.length / 2) d -= ring.length;
            while (d < -ring.length / 2) d += ring.length;

            if (Math.abs(d) > maxArc) return null;

            const theta = d * (isMobile ? 0.52 : 0.44);
            const x = Math.sin(theta) * radiusX;
            const z = (Math.cos(theta) - 1) * (isMobile ? 220 : 340);
            const rotateY = -theta * (isMobile ? 28 : 34);
            const scale = Math.max(0.7, 1.07 - Math.abs(d) * (isMobile ? 0.22 : 0.14));
            const opacity = Math.max(0, Math.min(1, (isMobile ? 1.15 : 1.35) - Math.abs(d) * (isMobile ? 0.55 : 0.36)));
            const zIndex = Math.round(100 - Math.abs(d) * 20);
            const isCenter = Math.abs(d) < 0.48;
            const price = effectiveUnitPrice(p);

            return (
              <div
                key={`${p._id}-${i}`}
                className={`orbit-card${isCenter ? ' is-center' : ''}`}
                style={{
                  transform: `translate3d(${x.toFixed(1)}px, 0px, ${z.toFixed(1)}px) rotateY(${rotateY.toFixed(1)}deg) scale(${scale.toFixed(3)})`,
                  opacity: opacity.toFixed(3),
                  zIndex,
                }}
              >
                <div className="orbit-card-inner">
                  <Link to={`/product/${p.slug}`} onClick={onSelectProduct} className="block">
                    <div className="orbit-img-wrap">
                      <img src={p.mainImage || '/images/hero-dora.jpg'} alt={p.name} loading="lazy" />
                    </div>
                  </Link>

                  <div className={`mt-3 text-left text-cream ${isMobile && !isCenter ? 'opacity-0' : ''}`}>
                    <div className="flex items-center justify-between gap-2 text-[10px] text-gold/90">
                      <span className="truncate uppercase tracking-wider">{p.category?.name}</span>
                      {p.packSize && <span className="shrink-0">{p.packSize}</span>}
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
                        onClick={() => void onQuickAdd(p)}
                        className="rounded-full bg-gold px-3 py-1 text-[11px] font-bold text-deep transition hover:bg-[#ebd188] active:scale-95"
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
          <div className="mx-5 mt-2 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-gold/25 bg-black/25 px-5 py-3.5 text-cream backdrop-blur-md">
            <div className="min-w-0">
              <p className="text-[11px] uppercase tracking-[0.2em] text-gold">Center Spotlight</p>
              <p className="truncate font-serif text-lg font-medium text-white">
                {activeProduct.name} — <span className="text-gold">{activeProduct.packSize}</span>
              </p>
              {activeProduct.ingredients && (
                <p className="truncate text-xs text-cream/70">{activeProduct.ingredients}</p>
              )}
            </div>
            <Link
              to={`/product/${activeProduct.slug}`}
              onClick={onSelectProduct}
              className="btn-shimmer shrink-0 rounded-full border border-gold/60 bg-gold/15 px-5 py-2 text-xs font-semibold text-gold transition hover:bg-gold hover:text-deep"
            >
              View Product →
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
