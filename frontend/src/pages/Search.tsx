import { FormEvent, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Loader from '../components/Loader';
import ProductCard from '../components/ProductCard';
import type { ProductSummary } from '../context/Cart';
import { api } from '../services/api';

export default function Search() {
  const [params, setParams] = useSearchParams();
  const initialQ = params.get('q') || '';
  const [input, setInput] = useState(initialQ);
  const [results, setResults] = useState<ProductSummary[]>([]);
  const [loading, setLoading] = useState(false);

  const query = params.get('q') || '';

  useEffect(() => {
    setInput(query);
    setLoading(true);
    const qs = query ? `?q=${encodeURIComponent(query)}&limit=36` : '?limit=12&sort=featured';
    api<{ items: ProductSummary[] }>(`/products${qs}`)
      .then((r) => setResults(r.items || []))
      .catch(() => setResults([]))
      .finally(() => setLoading(false));
  }, [query]);

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    setParams(input.trim() ? { q: input.trim() } : {});
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="font-serif text-3xl font-semibold text-forest">Search DORA Naturals</h1>
      <form onSubmit={onSubmit} className="mt-4 flex gap-3">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Search mango, kiwi, onion powder, moringa..."
          className="flex-1 rounded-full border border-gold/50 bg-white px-5 py-3 text-sm outline-none focus:border-forest"
        />
        <button type="submit" className="btn-shimmer rounded-full bg-forest px-6 py-3 text-sm font-semibold text-cream">
          Search
        </button>
      </form>

      {loading ? (
        <Loader />
      ) : results.length === 0 ? (
        <p className="mt-10 text-center text-sm text-ink/65">No products found for &ldquo;{query}&rdquo;.</p>
      ) : (
        <>
          <p className="mt-6 text-xs text-ink/65">
            {query ? `Showing ${results.length} results for "${query}"` : 'Popular products'}
          </p>
          <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {results.map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </div>
        </>
      )}
    </main>
  );
}
