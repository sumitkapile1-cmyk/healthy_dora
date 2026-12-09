import { useEffect, useState } from 'react';
import Loader from '../components/Loader';
import ProductCard from '../components/ProductCard';
import type { ProductSummary } from '../context/Cart';
import { api } from '../services/api';

type CategoryItem = { _id: string; name: string; slug: string; productCount?: number };

export default function Shop({ fixedCategory }: { fixedCategory?: string }) {
  const [products, setProducts] = useState<ProductSummary[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [selectedCat, setSelectedCat] = useState<string>(fixedCategory || '');
  const [sort, setSort] = useState('featured');
  const [inStock, setInStock] = useState(false);
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setSelectedCat(fixedCategory || '');
  }, [fixedCategory]);

  useEffect(() => {
    api<{ categories: CategoryItem[] }>('/categories')
      .then((r) => setCategories(r.categories || []))
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    params.set('limit', '48');
    params.set('sort', sort);
    if (selectedCat) params.set('category', selectedCat);
    if (inStock) params.set('inStock', 'true');
    if (q.trim()) params.set('q', q.trim());

    api<{ items: ProductSummary[] }>(`/products?${params.toString()}`)
      .then((r) => setProducts(r.items || []))
      .catch(() => setProducts([]))
      .finally(() => setLoading(false));
  }, [selectedCat, sort, inStock, q]);

  const currentCategory = categories.find((c) => c.slug === selectedCat);

  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <div className="rounded-3xl bg-forest px-6 py-8 text-cream shadow-lg md:px-10">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-gold">DORA Catalogue</p>
        <h1 className="mt-1 font-serif text-3xl font-semibold md:text-4xl">
          {currentCategory ? currentCategory.name : 'All Dehydrated Fruits & Powders'}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-cream/80">
          100% natural, small-batch dehydrated fruit slices and stone-milled fruit, vegetable &amp; superfood powders.
        </p>
      </div>

      {/* Filters Bar */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gold/30 bg-white p-4">
        <div className="flex flex-wrap items-center gap-2">
          {!fixedCategory && (
            <>
              <button
                type="button"
                onClick={() => setSelectedCat('')}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                  selectedCat === '' ? 'bg-forest text-gold' : 'bg-cream text-forest hover:bg-gold/20'
                }`}
              >
                All Products
              </button>
              {categories.map((c) => (
                <button
                  key={c._id}
                  type="button"
                  onClick={() => setSelectedCat(c.slug)}
                  className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                    selectedCat === c.slug ? 'bg-forest text-gold' : 'bg-cream text-forest hover:bg-gold/20'
                  }`}
                >
                  {c.name} {c.productCount ? `(${c.productCount})` : ''}
                </button>
              ))}
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Filter by name..."
            className="rounded-full border border-gold/40 bg-cream/60 px-4 py-1.5 text-xs outline-none focus:border-forest"
          />
          <label className="flex cursor-pointer items-center gap-1.5 text-xs font-medium text-forest">
            <input
              type="checkbox"
              checked={inStock}
              onChange={(e) => setInStock(e.target.checked)}
              className="accent-forest"
            />
            In stock only
          </label>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            aria-label="Sort products"
            className="rounded-full border border-gold/40 bg-white px-3 py-1.5 text-xs font-medium text-forest outline-none"
          >
            <option value="featured">Featured</option>
            <option value="newest">Newest</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
        </div>
      </div>

      {loading ? (
        <Loader />
      ) : products.length === 0 ? (
        <div className="mt-10 rounded-3xl border border-gold/30 bg-white p-12 text-center">
          <h2 className="font-serif text-2xl text-forest">No products match these filters</h2>
          <p className="mt-2 text-sm text-ink/65">Try clearing your search or selecting All Products.</p>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {products.map((p) => (
            <ProductCard key={p._id} product={p} />
          ))}
        </div>
      )}
    </main>
  );
}
