// Leaf module: order constants + types with NO imports back into orders.ts or
// orders.functions.ts. Both of those import FROM here. This breaks the runtime
// circular dependency (orders.ts ⇄ orders.functions.ts) that otherwise put
// ORDER_STATUSES in a temporal-dead-zone after bundling — placing an order
// crashed with "Cannot access 'ORDER_STATUSES' before initialization".

export const ORDER_STATUSES = [
  "New",
  "Confirmed",
  "Processing",
  "Shipped",
  "Delivered",
  "Cancelled",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export interface OrderItem {
  slug: string;
  name: string;
  image: string;
  price: number;
  qty: number;
  size?: string;
}

export interface Order {
  id: string;
  createdAt: number;
  customer: {
    name: string;
    phone: string;
    email?: string;
    city: string;
    area: string;
    address: string;
    landmark?: string;
    notes?: string;
  };
  items: OrderItem[];
  subtotal: number;
  delivery: number;
  total: number;
  payment: "cod";
  status: OrderStatus;
}
