import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import InteractiveRail from '../components/InteractiveRail';
import Loader from '../components/Loader';
import ProductCard from '../components/ProductCard';
import type { ProductSummary } from '../context/Cart';
import { api } from '../services/api';

type CategoryItem = {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  image?: string;
  productCount?: number;
};

const processSteps = [
  { step: '01', title: 'Farm Harvested', text: 'Hand-picked peak-ripeness Alphonso mangoes, Nashik onions, Nagpur oranges & organic moringa.' },
  { step: '02', title: 'Triple Washed & Sliced', text: 'Hygienically cleaned in food-grade stainless lines and precision-cut for even drying.' },
  { step: '03', title: 'Low-Temp Dehydration', text: 'Slow moisture removal preserves natural enzymes, vibrant color, and real taste.' },
  { step: '04', title: 'Cold-Milled & Sealed', text: 'Finely ground powders & crisp fruit medallions sealed in nitrogen-flushed pouches.' },
];

export default function Home() {
  const [products, setProducts] = useState<ProductSummary[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api<{ items: ProductSummary[] }>('/products?limit=24&sort=featured'),
      api<{ categories: CategoryItem[] }>('/categories'),
    ])
      .then(([pRes, cRes]) => {
        setProducts(pRes.items || []);
        setCategories(cRes.categories || []);
      })
      .catch(() => undefined)
      .finally(() => setLoading(false));
  }, []);

  const bestsellers = products.slice(0, 8);

  return (
    <main>
      {/* ===== CINEMATIC BLUSH-BURGUNDY 3D LUXURY HERO (Matches Reference Design) ===== */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#FDF6F4] via-[#F9EAE7] to-[#F3DBD7] text-ink">
        {/* Soft bokeh blush circles */}
        <div className="pointer-events-none absolute -right-20 -top-20 h-96 w-96 rounded-full bg-[#F4C9C7]/45 blur-2xl" />
        <div className="pointer-events-none absolute left-1/3 top-12 h-44 w-44 rounded-full bg-[#F4C9C7]/35 blur-xl" />

        <div className="relative z-10 mx-auto grid max-w-6xl items-center gap-8 px-5 pb-8 pt-6 md:grid-cols-12 md:py-12">
          <div className="animate-fade-up md:col-span-6">
            <span className="inline-flex items-center gap-2 rounded-full bg-[#F4C9C7]/60 px-4 py-1.5 text-xs font-semibold text-forest">
              100% Fruit • No Added Sugar
            </span>

            <h1 className="mt-4 font-serif text-5xl font-bold leading-[1.02] tracking-tight text-forest sm:text-6xl">
              HEALTHY DORA
            </h1>
            <p className="mt-1.5 font-serif text-2xl font-semibold text-ink sm:text-3xl">
              Nature, Preserved Beautifully.
            </p>
            <p className="mt-2.5 max-w-md text-sm leading-relaxed text-ink/75 sm:text-base">
              Premium Dehydrated Fruits, Vegetables &amp; Superfood Powders.
            </p>

            {/* 4 Benefit Circles */}
            <div className="mt-6 grid grid-cols-4 gap-2 sm:max-w-md sm:gap-4">
              {[
                { label: 'No Sugar\nNo Oil', icon: '🌿' },
                { label: '100%\nNatural', icon: '🍎' },
                { label: 'Rich in\nNutrition', icon: '❤️' },
                { label: 'Easy to\nCarry', icon: '🎒' },
              ].map((b) => (
                <div key={b.label} className="flex flex-col items-center text-center">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#F4C9C7]/55 text-lg text-forest shadow-sm transition-transform duration-300 hover:-translate-y-1">
                    {b.icon}
                  </div>
                  <span className="mt-1.5 whitespace-pre-line text-[11px] font-medium leading-tight text-ink/80">
                    {b.label}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                to="/shop"
                className="btn-shimmer rounded-full bg-forest px-7 py-3.5 text-xs font-bold uppercase tracking-wider text-white shadow-lg transition hover:bg-deep sm:text-sm"
              >
                EXPLORE PRODUCTS →
              </Link>
              <Link
                to="/process"
                className="rounded-full border border-forest/35 bg-white/75 px-7 py-3.5 text-xs font-bold uppercase tracking-wider text-forest transition hover:bg-white sm:text-sm"
              >
                OUR PROCESS
              </Link>
            </div>
          </div>

          {/* Right: Floating 3D Hero Fruit Composition */}
          <div className="relative flex justify-center md:col-span-6">
            <div className="animate-float-slow relative w-full max-w-lg overflow-hidden rounded-[32px] border border-white/70 bg-white/30 p-2 shadow-[0_28px_60px_-18px_rgba(91,10,34,0.28)] backdrop-blur-sm">
              <img
                src="/images/hero-dora.jpg"
                alt="Dehydrated mango, kiwi, orange, apple and strawberry slices in a wooden bowl"
                className="h-[290px] w-full rounded-[26px] object-cover object-center sm:h-[380px] md:h-[430px]"
              />
            </div>
          </div>
        </div>

        {/* Bottom White Trust Strip */}
        <div className="relative z-10 mx-auto max-w-6xl px-4 pb-8">
          <ul className="grid grid-cols-2 gap-4 rounded-3xl border border-white/80 bg-white/85 px-6 py-4 shadow-[0_16px_40px_-14px_rgba(91,10,34,0.14)] backdrop-blur-md md:grid-cols-4">
            {[
              { title: 'Fast Delivery', icon: '🚚' },
              { title: 'Pure & Natural', icon: '🍃' },
              { title: 'Trusted Quality', icon: '🛡️' },
              { title: 'Healthy Choice Everyday', icon: '⭐' },
            ].map((item) => (
              <li key={item.title} className="flex items-center justify-center gap-2.5 text-xs font-semibold text-forest sm:text-sm">
                <span className="text-base">{item.icon}</span>
                <span>{item.title}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ===== INTERACTIVE RAIL PRODUCT SLIDER (from Interactive Rail video) ===== */}
      {loading ? <Loader /> : <InteractiveRail products={products} categories={categories} />}

      {/* ===== DUAL COLLECTION BANNERS (using uploaded collection photos) ===== */}
      <section className="mx-auto max-w-6xl px-4 py-8">
        <div className="grid gap-6 md:grid-cols-2">
          <Link
            to="/category/dehydrated-fruits"
            className="dora-card group relative overflow-hidden rounded-3xl border border-gold/30 bg-forest text-cream"
          >
            <img
              src="/images/categories/fruits-collection.jpg"
              alt="DORA Naturals Dehydrated Fruits Collection"
              className="h-72 w-full object-cover opacity-80 transition duration-500 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-forest via-forest/45 to-transparent p-7 flex flex-col justify-end">
              <span className="text-[11px] font-semibold uppercase tracking-[0.24em] text-gold">250 g Resealable Packs</span>
              <h3 className="mt-1 font-serif text-3xl font-semibold text-white">Dehydrated Whole Fruits</h3>
              <p className="mt-1 text-xs text-cream/85">Mango, Kiwi, Orange, Banana &amp; Apple — crisp, pure, zero oil.</p>
              <span className="mt-4 inline-block text-xs font-semibold text-gold">Shop Dehydrated Fruits →</span>
            </div>
          </Link>

          <Link
            to="/category/fruit-powders"
            className="dora-card group relative overflow-hidden rounded-3xl border border-gold/30 bg-forest text-cream"
          >
            <img
              src="/images/categories/powders-collection.jpg"
              alt="DORA Naturals Dehydrated Fruit & Vegetable Powders"
              className="h-72 w-full object-cover opacity-80 transition duration-500 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-forest via-forest/45 to-transparent p-7 flex flex-col justify-end">
              <span className="text-[11px] font-semibold uppercase tracking-[0.24em] text-gold">100 g Culinary &amp; Smoothie Pouches</span>
              <h3 className="mt-1 font-serif text-3xl font-semibold text-white">Fruit, Veggie &amp; Moringa Powders</h3>
              <p className="mt-1 text-xs text-cream/85">Mango, Kiwi, Orange, Banana, Apple, Onion, Tomato, Garlic &amp; Moringa.</p>
              <span className="mt-4 inline-block text-xs font-semibold text-gold">Shop Pure Powders →</span>
            </div>
          </Link>
        </div>
      </section>

      {/* ===== SIGNATURE BESTSELLERS GRID ===== */}
      {!loading && bestsellers.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 py-12">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-forest/65">Customer Favorites</p>
              <h2 className="mt-1 font-serif text-3xl font-semibold text-forest md:text-4xl">Signature Pantry Essentials</h2>
            </div>
            <Link
              to="/shop"
              className="rounded-full border border-forest px-5 py-2 text-xs font-semibold text-forest transition hover:bg-forest hover:text-cream"
            >
              View All {products.length} Products →
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {bestsellers.map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* ===== 4-STEP CRAFT STRIP ===== */}
      <section className="bg-deep py-14 text-cream">
        <div className="mx-auto max-w-6xl px-4">
          <div className="text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.26em] text-gold">Farm to Pouch</p>
            <h2 className="mt-1 font-serif text-3xl font-semibold text-white md:text-4xl">Crafted Without Shortcuts</h2>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {processSteps.map((s) => (
              <div key={s.step} className="rounded-2xl border border-gold/25 bg-forest/70 p-6 transition hover:border-gold">
                <span className="font-serif text-3xl font-bold text-gold/80">{s.step}</span>
                <h3 className="mt-3 font-serif text-xl font-semibold text-white">{s.title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-cream/75">{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== B2B BULK ORDERS BANNER ===== */}
      <section className="mx-auto max-w-6xl px-4 py-12">
        <div className="flex flex-col items-start justify-between gap-6 rounded-3xl border border-gold/40 bg-gradient-to-r from-forest via-deep to-forest p-8 text-cream shadow-xl md:flex-row md:items-center md:p-10">
          <div className="max-w-xl">
            <span className="text-xs font-semibold uppercase tracking-[0.24em] text-gold">B2B • HoReCa • Food Brands</span>
            <h2 className="mt-2 font-serif text-3xl font-semibold text-white">Wholesale &amp; Custom Bulk Supply</h2>
            <p className="mt-2 text-sm text-cream/80">
              Supplying bakeries, beverage startups, cloud kitchens, and export buyers with 5 kg – 500 kg bulk dehydrated fruit &amp; vegetable powders.
            </p>
          </div>
          <Link
            to="/bulk-orders"
            className="btn-shimmer shrink-0 rounded-full bg-gold px-7 py-3.5 text-sm font-semibold text-forest transition hover:bg-[#e5c879]"
          >
            Request Bulk Quote →
          </Link>
        </div>
      </section>
    </main>
  );
}
