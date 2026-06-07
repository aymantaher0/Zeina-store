import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { getServiceClient, requireAdmin, publicImageUrl } from "../supabase/server";
import { ORDER_STATUSES, type Order, type OrderItem } from "../orders.types";

const auth = z.string().min(1, "Auth token required");

const itemSchema = z.object({
  slug: z.string(),
  name: z.string(),
  image: z.string().default(""),
  price: z.number(),
  qty: z.number().int().min(1),
  size: z.string().optional(),
});

const placeOrderSchema = z.object({
  customer: z.object({
    name: z.string().min(1),
    phone: z.string().min(1),
    email: z.string().optional(),
    city: z.string().default(""),
    area: z.string().default(""),
    address: z.string().default(""),
    landmark: z.string().optional(),
    notes: z.string().optional(),
  }),
  items: z.array(itemSchema).min(1),
  subtotal: z.number(),
  delivery: z.number(),
  total: z.number(),
});

type OrderRow = Record<string, unknown>;
type ItemRow = Record<string, unknown>;

function mapOrder(o: OrderRow, items: ItemRow[]): Order {
  return {
    id: String(o.code),
    createdAt: o.created_at ? Date.parse(String(o.created_at)) : Date.now(),
    customer: {
      name: String(o.customer_name ?? ""),
      phone: String(o.customer_phone ?? ""),
      email: (o.customer_email as string) || undefined,
      city: String(o.city ?? ""),
      area: String(o.area ?? ""),
      address: String(o.address ?? ""),
      landmark: (o.landmark as string) || undefined,
      notes: (o.notes as string) || undefined,
    },
    items: items
      .filter((i) => String(i.order_id) === String(o.id))
      .map<OrderItem>((i) => ({
        slug: String(i.slug),
        name: String(i.name),
        image: publicImageUrl(String(i.image ?? "")),
        price: Number(i.price ?? 0),
        qty: Number(i.qty ?? 1),
        size: (i.size as string) || undefined,
      })),
    subtotal: Number(o.subtotal ?? 0),
    delivery: Number(o.delivery ?? 0),
    total: Number(o.total ?? 0),
    payment: "cod",
    status: ORDER_STATUSES.includes(o.status as never)
      ? (o.status as Order["status"])
      : "New",
  };
}

/** Public: place a cash-on-delivery order. Returns the created order (with its
 *  generated ZN-#### code as id). */
export const placeOrder = createServerFn({ method: "POST" })
  .inputValidator(placeOrderSchema)
  .handler(async ({ data }): Promise<Order> => {
    const sb = getServiceClient();
    const { data: order, error } = await sb
      .from("orders")
      .insert({
        customer_name: data.customer.name,
        customer_phone: data.customer.phone,
        customer_email: data.customer.email ?? null,
        city: data.customer.city,
        area: data.customer.area,
        address: data.customer.address,
        landmark: data.customer.landmark ?? null,
        notes: data.customer.notes ?? null,
        subtotal: data.subtotal,
        delivery: data.delivery,
        total: data.total,
        payment: "cod",
        status: "New",
      })
      .select("*")
      .single();
    if (error || !order) throw new Error(error?.message ?? "Failed to create order");

    const { error: iErr } = await sb.from("order_items").insert(
      data.items.map((i) => ({
        order_id: order.id,
        slug: i.slug,
        name: i.name,
        image: i.image,
        price: i.price,
        qty: i.qty,
        size: i.size ?? null,
      })),
    );
    if (iErr) throw new Error(iErr.message);

    return mapOrder(
      order,
      data.items.map((i) => ({ ...i, order_id: order.id, image: i.image })),
    );
  });

/** Admin: list all orders, newest first. */
export const listOrders = createServerFn({ method: "POST" })
  .inputValidator(z.object({ token: auth }))
  .handler(async ({ data }): Promise<Order[]> => {
    await requireAdmin(data.token);
    const sb = getServiceClient();
    const [orders, items] = await Promise.all([
      sb.from("orders").select("*").order("created_at", { ascending: false }),
      sb.from("order_items").select("*"),
    ]);
    const itemRows = items.data ?? [];
    return (orders.data ?? []).map((o) => mapOrder(o, itemRows));
  });

/** Admin: update an order's status (matched by its ZN-#### code). */
export const setOrderStatus = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({ token: auth, code: z.string().min(1), status: z.enum(ORDER_STATUSES) }),
  )
  .handler(async ({ data }) => {
    await requireAdmin(data.token);
    const sb = getServiceClient();
    const { error } = await sb.from("orders").update({ status: data.status }).eq("code", data.code);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
