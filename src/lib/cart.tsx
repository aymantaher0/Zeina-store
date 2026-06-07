import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useProducts, type Product } from "./content";

export interface CartItem {
  slug: string;
  qty: number;
  size?: string;
}

interface CartCtx {
  items: CartItem[];
  add: (slug: string, qty?: number, size?: string) => void;
  remove: (slug: string, size?: string) => void;
  setQty: (slug: string, qty: number, size?: string) => void;
  clear: () => void;
  count: number;
  subtotal: number;
  detailed: { product: Product; qty: number; size?: string; lineTotal: number }[];
}

const Ctx = createContext<CartCtx | null>(null);
const KEY = "zeina-cart";

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const products = useProducts();

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setItems(JSON.parse(raw));
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(items));
    } catch {
      /* ignore */
    }
  }, [items]);

  const value = useMemo<CartCtx>(() => {
    const detailed = items
      .map((i) => {
        const product = products.find((p) => p.slug === i.slug);
        if (!product) return null;
        const sizePrice = i.size
          ? (product.sizes.find((s) => s.label === i.size)?.price ?? product.price)
          : (product.sizes[0]?.price ?? product.price);
        return { product, qty: i.qty, size: i.size, lineTotal: sizePrice * i.qty };
      })
      .filter(Boolean) as { product: Product; qty: number; size?: string; lineTotal: number }[];
    return {
      items,
      add: (slug, qty = 1, size?: string) =>
        setItems((cur) => {
          const key = size ? `${slug}::${size}` : slug;
          const existing = cur.find((i) =>
            size ? i.slug === slug && i.size === size : i.slug === slug,
          );
          if (existing) {
            return cur.map((i) =>
              size
                ? i.slug === slug && i.size === size
                  ? { ...i, qty: i.qty + qty }
                  : i
                : i.slug === slug
                  ? { ...i, qty: i.qty + qty }
                  : i,
            );
          }
          return [...cur, { slug, qty, size }];
        }),
      remove: (slug, size?: string) =>
        setItems((cur) =>
          size
            ? cur.filter((i) => !(i.slug === slug && i.size === size))
            : cur.filter((i) => i.slug !== slug),
        ),
      setQty: (slug, qty, size?: string) =>
        setItems((cur) =>
          cur
            .map((i) =>
              size
                ? i.slug === slug && i.size === size
                  ? { ...i, qty: Math.max(1, qty) }
                  : i
                : i.slug === slug
                  ? { ...i, qty: Math.max(1, qty) }
                  : i,
            )
            .filter((i) => i.qty > 0),
        ),
      clear: () => setItems([]),
      count: items.reduce((s, i) => s + i.qty, 0),
      subtotal: detailed.reduce((s, l) => s + l.lineTotal, 0),
      detailed,
    };
  }, [items]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCart() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
