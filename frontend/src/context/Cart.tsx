import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../services/api';
import { useAuth } from './Auth';

export type ProductSummary = {
  _id: string;
  name: string;
  slug: string;
  price: number;
  salePrice?: number;
  packSize?: string;
  mainImage?: string;
  stockQuantity: number;
  category?: { _id: string; name: string; slug: string };
  badges?: string[];
  ingredients?: string;
  description?: string;
};

export type CartEntry = {
  product: ProductSummary;
  quantity: number;
};

type CartContextValue = {
  items: CartEntry[];
  count: number;
  subtotal: number;
  loading: boolean;
  addItem: (product: ProductSummary, quantity?: number) => Promise<void>;
  updateQty: (productId: string, quantity: number) => Promise<void>;
  removeItem: (productId: string) => Promise<void>;
  clearCart: () => Promise<void>;
  refreshCart: () => Promise<void>;
};

const GUEST_CART_KEY = 'dora_guest_cart_v1';
const CartContext = createContext<CartContextValue | null>(null);

function readGuestCart(): CartEntry[] {
  try {
    const raw = localStorage.getItem(GUEST_CART_KEY);
    return raw ? (JSON.parse(raw) as CartEntry[]) : [];
  } catch {
    return [];
  }
}

function writeGuestCart(items: CartEntry[]) {
  try {
    localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
  } catch {
    /* ignore */
  }
}

export function effectiveUnitPrice(p: Pick<ProductSummary, 'price' | 'salePrice'>): number {
  return p.salePrice && p.salePrice > 0 && p.salePrice < p.price ? p.salePrice : p.price;
}

export function CartProvider({ children }: { children: ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const [items, setItems] = useState<CartEntry[]>([]);
  const [loading, setLoading] = useState(false);

  const refreshCart = useCallback(async () => {
    if (!user) {
      setItems(readGuestCart());
      return;
    }
    setLoading(true);
    try {
      const guest = readGuestCart();
      if (guest.length > 0) {
        for (const g of guest) {
          await api('/cart', { method: 'POST', body: { productId: g.product._id, quantity: g.quantity } }).catch(
            () => undefined
          );
        }
        localStorage.removeItem(GUEST_CART_KEY);
      }
      const res = await api<{ items: CartEntry[] }>('/cart');
      setItems(res.items || []);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!authLoading) void refreshCart();
  }, [authLoading, refreshCart]);

  async function addItem(product: ProductSummary, quantity = 1) {
    if (!user) {
      const current = readGuestCart();
      const idx = current.findIndex((c) => c.product._id === product._id);
      if (idx >= 0) {
        current[idx].quantity = Math.min(product.stockQuantity || 50, current[idx].quantity + quantity);
      } else {
        current.push({ product, quantity });
      }
      writeGuestCart(current);
      setItems([...current]);
      return;
    }
    const res = await api<{ items: CartEntry[] }>('/cart', {
      method: 'POST',
      body: { productId: product._id, quantity },
    });
    setItems(res.items);
  }

  async function updateQty(productId: string, quantity: number) {
    if (quantity <= 0) return removeItem(productId);
    if (!user) {
      const next = readGuestCart().map((c) => (c.product._id === productId ? { ...c, quantity } : c));
      writeGuestCart(next);
      setItems(next);
      return;
    }
    const res = await api<{ items: CartEntry[] }>(`/cart/${productId}`, {
      method: 'PUT',
      body: { quantity },
    });
    setItems(res.items);
  }

  async function removeItem(productId: string) {
    if (!user) {
      const next = readGuestCart().filter((c) => c.product._id !== productId);
      writeGuestCart(next);
      setItems(next);
      return;
    }
    const res = await api<{ items: CartEntry[] }>(`/cart/${productId}`, { method: 'DELETE' });
    setItems(res.items);
  }

  async function clearCart() {
    if (!user) {
      localStorage.removeItem(GUEST_CART_KEY);
      setItems([]);
      return;
    }
    await api('/cart', { method: 'DELETE' });
    setItems([]);
  }

  const count = items.reduce((sum, i) => sum + i.quantity, 0);
  const subtotal = items.reduce((sum, i) => sum + effectiveUnitPrice(i.product) * i.quantity, 0);

  return (
    <CartContext.Provider value={{ items, count, subtotal, loading, addItem, updateQty, removeItem, clearCart, refreshCart }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside <CartProvider>');
  return ctx;
}
