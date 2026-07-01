import type { Product } from "./products";
import { placeOrder, listOrders, setOrderStatus } from "./api/orders.functions";
import { authToken } from "./supabase/client";

// Re-export order constants/types from the leaf module so existing
// `@/lib/orders` importers keep working, while the canonical source lives in a
// dependency-free file (breaks the orders.ts ⇄ orders.functions.ts cycle).
export { ORDER_STATUSES } from "./orders.types";
export type { OrderStatus, OrderItem, Order } from "./orders.types";

import type { Order, OrderStatus, OrderItem } from "./orders.types";

/** Admin: load all orders (newest first). Requires an authenticated session. */
export async function getOrders(): Promise<Order[]> {
  return listOrders({ data: { token: authToken() ?? "" } });
}

/** Public: place a cash-on-delivery order. */
export async function createOrder(
  input: Omit<Order, "id" | "createdAt" | "status" | "payment">,
): Promise<Order> {
  return placeOrder({ data: input });
}

/** Admin: update an order's status (by its ZN-#### code). */
export async function updateOrderStatus(code: string, status: OrderStatus): Promise<void> {
  await setOrderStatus({ data: { token: authToken() ?? "", code, status } });
}

export function itemFromProduct(product: Product, qty: number, size?: string): OrderItem {
  const price = size
    ? (product.sizes.find((s) => s.label === size)?.price ?? product.price)
    : (product.sizes[0]?.price ?? product.price);
  return {
    slug: product.slug,
    name: product.name,
    image: product.image,
    price,
    qty,
    size,
  };
}

export function timeAgo(ts: number): string {
  const diff = Date.now() - ts;
  const m = Math.floor(diff / 60000);
  if (m < 1) return "Just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d === 1) return "Yesterday";
  return `${d}d ago`;
}
