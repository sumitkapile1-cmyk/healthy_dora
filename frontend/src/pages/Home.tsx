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

const pillars = [
  { title: '100% Pure Fruit & Veg', desc: 'Single-origin Indian harvests with zero fillers or maltodextrin.' },
  { title: 'Zero Added Sugar & Oil', desc: 'Gentle air dehydration — never fried, never glazed.' },
  { title: 'Nutrient-Locked Mill', desc: 'Low-temperature dehydration keeps vitamins, color & aroma intact.' },
  { title: 'Resealable Freshness', desc: 'Moisture-barrier pouches packed fresh in Pune for pantry longevity.' },
];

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
      {/* ===== CINEMATIC LUXURY HERO ===== */}
      <section className="relative overflow-hidden bg-forest text-cream">
        <div className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-gold/10 blur-3xl" />
        <div className="pointer-events-none absolute bottom-0 right-0 h-96 w-96 rounded-full bg-emerald-700/20 blur-3xl" />

        <div className="mx-auto max-w-6xl md:grid md:grid-cols-2 md:items-center">
          <div className="animate-fade-up px-5 pb-8 pt-10 md:py-20">
            <span className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-gold/10 px-3.5 py-1 text-[11px] font-semibold tracking-[0.25em] text-gold">
              DORA INDUSTRIES • CRAFTED IN PUNE
            </span>
            <h1 className="mt-4 font-serif text-5xl font-semibold leading-[1.08] md:text-6xl">
              DORA <span className="text-gold italic">Naturals</span>
            </h1>
            <p className="mt-2 font-serif text-xl italic text-gold/90 md:text-2xl">
              Dehydrated Fruits, Vegetables &amp; Superfood Powders
            </p>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-cream/85">
              Pure sun-ripened harvests transformed through gentle low-temperature dehydration. Zero added sugar, zero oil, zero preservatives — just vibrant real nutrition.
            </p>

            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                to="/shop"
                className="btn-shimmer animate-pulse-gold rounded-full bg-gold px-7 py-3.5 text-sm font-semibold text-forest transition hover:bg-[#e5c879]"
              >
                Explore All Products
              </Link>
              <Link
                to="/process"
                className="rounded-full border border-gold/60 px-7 py-3.5 text-sm font-semibold text-cream transition hover:bg-gold/15"
              >
                Our Dehydration Craft
              </Link>
            </div>

            <div className="mt-8 flex flex-wrap gap-6 border-t border-gold/20 pt-5 text-xs text-cream/80">
              <div>
                <strong className="block font-serif text-xl text-gold">14+</strong>
                <span>Pure Varieties</span>
              </div>
              <div>
                <strong className="block font-serif text-xl text-gold">0%</strong>
                <span>Added Sugar / Oil</span>
              </div>
              <div>
                <strong className="block font-serif text-xl text-gold">Free</strong>
                <span>Shipping Above ₹999</span>
              </div>
            </div>
          </div>

          <div className="relative bg-deep">
            <img
              src="/images/hero-dora.jpg"
              alt="Carved wooden bowl overflowing with floating dehydrated mango, kiwi, orange, apple and strawberry slices"
              className="h-[360px] w-full object-cover object-[70%_50%] md:h-[580px]"
            />
            <div className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-forest to-transparent md:inset-y-0 md:right-auto md:h-auto md:w-28 md:bg-gradient-to-r" />
            <div className="animate-float-slow absolute bottom-5 right-5 rounded-2xl border border-gold/40 bg-forest/85 px-4 py-3 text-xs shadow-xl backdrop-blur-md">
              <p className="font-semibold text-gold">100% Natural Harvest</p>
              <p className="text-cream/80">Small-batch slow dehydrated</p>
            </div>
          </div>
        </div>

        <ul className="mx-auto grid max-w-6xl grid-cols-1 gap-3 px-5 pb-10 pt-2 sm:grid-cols-2 md:grid-cols-4">
          {pillars.map((p) => (
            <li key={p.title} className="rounded-2xl border border-gold/25 bg-deep/70 p-4 backdrop-blur-sm">
              <p className="font-serif text-base font-semibold text-gold">{p.title}</p>
              <p className="mt-1 text-xs leading-relaxed text-cream/75">{p.desc}</p>
            </li>
          ))}
        </ul>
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
