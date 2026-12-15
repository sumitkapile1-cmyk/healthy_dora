import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Loader from '../components/Loader';
import { api } from '../services/api';
import Shop from './Shop';

type CategoryItem = { _id: string; name: string; slug: string; description?: string; image?: string; productCount?: number };

export default function Category() {
  const { slug } = useParams();
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api<{ categories: CategoryItem[] }>('/categories')
      .then((r) => setCategories(r.categories || []))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) return <Loader />;

  if (slug) {
    const activeCat = categories.find((c) => c.slug === slug);
    return (
      <div>
        {activeCat && (
          <section className="border-b border-gold/25 bg-gradient-to-r from-forest via-deep to-forest text-cream">
            <div className="mx-auto grid max-w-6xl items-center gap-6 px-4 py-8 md:grid-cols-2 md:py-10">
              <div>
                <Link to="/categories" className="text-xs font-semibold uppercase tracking-[0.2em] text-gold hover:underline">
                  ← All Collections
                </Link>
                <h1 className="mt-2 font-serif text-3xl font-semibold text-white sm:text-4xl">{activeCat.name}</h1>
                {activeCat.description && <p className="mt-2 text-sm text-cream/80">{activeCat.description}</p>}
                <span className="mt-4 inline-block rounded-full border border-gold/40 bg-gold/15 px-3.5 py-1 text-xs font-semibold text-gold">
                  {activeCat.productCount ?? 0} Available Products
                </span>
              </div>
              <div className="overflow-hidden rounded-2xl border border-gold/30 bg-[#f6f2e7] shadow-lg">
                <img
                  src={activeCat.image || '/images/categories/powders-collection.jpg'}
                  alt={activeCat.name}
                  className="aspect-[16/10] w-full object-contain"
                />
              </div>
            </div>
          </section>
        )}
        <Shop fixedCategory={slug} />
      </div>
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:py-12">
      <div className="animate-fade-up text-center md:text-left">
        <span className="text-xs font-bold uppercase tracking-[0.26em] text-forest/65">Healthy DORA Collections</span>
        <h1 className="mt-2 font-serif text-3xl font-semibold text-forest sm:text-4xl md:text-5xl">
          Explore Our Collections
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-ink/75 sm:text-base">
          Discover nature&apos;s finest dehydrated fruits, vegetables, herbal superfoods and natural powders.
        </p>
      </div>

      <div className="mt-9 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((c) => (
          <Link
            key={c._id}
            to={`/category/${c.slug}`}
            className="dora-card group flex h-full flex-col overflow-hidden rounded-3xl border border-gold/35 bg-white shadow-sm"
          >
            <div className="aspect-[16/10] overflow-hidden bg-[#f6f2e7]">
              <img
                src={c.image || '/images/categories/powders-collection.jpg'}
                alt={c.name}
                loading="lazy"
                className="h-full w-full object-contain transition duration-500 group-hover:scale-105"
              />
            </div>
            <div className="flex flex-1 flex-col p-6">
              <div className="flex items-start justify-between gap-2">
                <h2 className="font-serif text-2xl font-semibold text-forest transition-colors group-hover:text-emerald-800">
                  {c.name}
                </h2>
                <span className="shrink-0 rounded-full border border-gold/30 bg-cream px-3 py-1 text-xs font-bold text-forest">
                  {c.productCount ?? 0} items
                </span>
              </div>
              {c.description && <p className="mt-2.5 flex-1 text-sm leading-relaxed text-ink/75">{c.description}</p>}
              <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-forest group-hover:text-gold">
                Explore Category <span aria-hidden="true">→</span>
              </span>
            </div>
          </Link>
        ))}
      </div>
    </main>
  );
}
