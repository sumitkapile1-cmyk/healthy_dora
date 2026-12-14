import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Loader from '../components/Loader';
import { api } from '../services/api';
import Shop from './Shop';

type CategoryItem = { _id: string; name: string; slug: string; description?: string; image?: string; productCount?: number };

export default function Category() {
  const { slug } = useParams();
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [loading, setLoading] = useState(!slug);

  useEffect(() => {
    if (slug) return;
    api<{ categories: CategoryItem[] }>('/categories')
      .then((r) => setCategories(r.categories || []))
      .finally(() => setLoading(false));
  }, [slug]);

  if (slug) return <Shop fixedCategory={slug} />;
  if (loading) return <Loader />;

  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="font-serif text-3xl font-semibold text-forest md:text-4xl">Explore Categories</h1>
      <p className="mt-2 text-sm text-ink/70">Choose from our pure dehydrated fruit slices and stone-milled food powders.</p>

      <div className="mt-8 grid gap-6 sm:grid-cols-2">
        {categories.map((c) => (
          <Link
            key={c._id}
            to={`/category/${c.slug}`}
            className="dora-card group overflow-hidden rounded-3xl border border-gold/30 bg-white shadow-sm"
          >
            <div className="aspect-[16/10] overflow-hidden bg-[#f7f3e8]">
              <img
                src={c.image || '/images/categories/powders-collection.jpg'}
                alt={c.name}
                className="h-full w-full object-contain transition duration-500 group-hover:scale-105"
              />
            </div>
            <div className="p-6">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-2xl font-semibold text-forest">{c.name}</h2>
                <span className="rounded-full bg-cream px-3 py-1 text-xs font-semibold text-forest">
                  {c.productCount ?? 0} items
                </span>
              </div>
              {c.description && <p className="mt-2 text-sm text-ink/75">{c.description}</p>}
              <span className="mt-4 inline-block text-xs font-semibold text-emerald-800">Browse Category →</span>
            </div>
          </Link>
        ))}
      </div>
    </main>
  );
}
