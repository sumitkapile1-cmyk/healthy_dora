import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../services/api';
import { useAuth } from './Auth';
import type { ProductSummary } from './Cart';

type WishlistContextValue = {
  items: ProductSummary[];
  count: number;
  has: (productId: string) => boolean;
  toggle: (product: ProductSummary) => Promise<void>;
};

const GUEST_WISHLIST_KEY = 'dora_guest_wishlist_v1';
const WishlistContext = createContext<WishlistContextValue | null>(null);

function readGuestWishlist(): ProductSummary[] {
  try {
    const raw = localStorage.getItem(GUEST_WISHLIST_KEY);
    return raw ? (JSON.parse(raw) as ProductSummary[]) : [];
  } catch {
    return [];
  }
}

export function WishlistProvider({ children }: { children: ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const [items, setItems] = useState<ProductSummary[]>([]);

  const refresh = useCallback(async () => {
    if (!user) {
      setItems(readGuestWishlist());
      return;
    }
    try {
      const res = await api<{ products: ProductSummary[] }>('/wishlist');
      setItems(res.products || []);
    } catch {
      setItems([]);
    }
  }, [user]);

  useEffect(() => {
    if (!authLoading) void refresh();
  }, [authLoading, refresh]);

  function has(productId: string) {
    return items.some((p) => p._id === productId);
  }

  async function toggle(product: ProductSummary) {
    if (!user) {
      const current = readGuestWishlist();
      const exists = current.some((p) => p._id === product._id);
      const next = exists ? current.filter((p) => p._id !== product._id) : [product, ...current];
      localStorage.setItem(GUEST_WISHLIST_KEY, JSON.stringify(next));
      setItems(next);
      return;
    }
    const res = await api<{ products: ProductSummary[] }>(`/wishlist/${product._id}`, { method: 'POST' });
    setItems(res.products);
  }

  return (
    <WishlistContext.Provider value={{ items, count: items.length, has, toggle }}>
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error('useWishlist must be used inside <WishlistProvider>');
  return ctx;
}
