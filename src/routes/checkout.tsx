import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Minus, Plus, Trash2, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { useCart } from "@/lib/cart";
import { usePrice } from "@/lib/currency";
import { createOrder, itemFromProduct, type Order } from "@/lib/orders";

const DELIVERY = 50;

export const Route = createFileRoute("/checkout")({
  head: () => ({
    meta: [{ title: "Checkout — Zeina" }],
  }),
  component: Checkout,
});

function Checkout() {
  const { detailed, subtotal, setQty, remove, clear, count } = useCart();
  const price = usePrice();
  const [placed, setPlaced] = useState<Order | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (placed) {
    return (
      <div className="container-zeina max-w-2xl py-20 text-center">
        <CheckCircle2 className="mx-auto text-taupe" size={48} />
        <span className="eyebrow mt-6 inline-block">Order confirmed</span>
        <h1 className="mt-3 font-serif text-4xl md:text-5xl">
          Thank you, {placed.customer.name.split(" ")[0]}
        </h1>
        <p className="mx-auto mt-4 max-w-md text-muted-foreground">
          Your order has been received. We will call you on {placed.customer.phone} shortly to
          confirm delivery.
        </p>

        <div className="mx-auto mt-8 rounded-md border border-border bg-background p-6 text-left">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div>
              <div className="eyebrow">Order number</div>
              <div className="font-serif text-xl">{placed.id}</div>
            </div>
            <span className="rounded-full bg-cream px-3 py-1 text-[0.65rem] uppercase tracking-widest">
              {placed.status}
            </span>
          </div>
          <ul className="mt-4 divide-y divide-border text-sm">
            {placed.items.map((i) => (
              <li key={`${i.slug}-${i.size || ""}`} className="flex justify-between gap-2 py-2">
                <span>
                  {i.name}
                  {i.size ? ` (${i.size})` : ""}{" "}
                  <span className="text-muted-foreground">× {i.qty}</span>
                </span>
                <span>{price(i.price * i.qty)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-4 space-y-1 border-t border-border pt-3 text-sm">
            <div className="flex justify-between">
              <dt>Subtotal</dt>
              <dd>{price(placed.subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt>Delivery</dt>
              <dd>{price(placed.delivery)}</dd>
            </div>
            <div className="flex justify-between font-serif text-base">
              <dt>Total (Cash on Delivery)</dt>
              <dd>{price(placed.total)}</dd>
            </div>
          </dl>
          <p className="mt-4 text-xs text-muted-foreground">
            Delivering to {placed.customer.address}, {placed.customer.area}, {placed.customer.city}.
          </p>
        </div>

        <Link
          to="/shop"
          className="mt-8 inline-block rounded-full bg-foreground px-6 py-3 text-xs uppercase tracking-[0.2em] text-background"
        >
          Continue Shopping
        </Link>
      </div>
    );
  }

  return (
    <>
      <section className="bg-secondary/50">
        <div className="container-zeina py-12 text-center">
          <span className="eyebrow">Checkout</span>
          <h1 className="mt-3 font-serif text-4xl md:text-5xl">Confirm Your Order</h1>
        </div>
      </section>

      <div className="container-zeina grid gap-10 py-14 lg:grid-cols-[1.3fr_1fr]">
        <form
          id="order-form"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!count || submitting) return;
            const fd = new FormData(e.currentTarget as HTMLFormElement);
            setSubmitting(true);
            try {
              const order = await createOrder({
                customer: {
                  name: String(fd.get("name") || ""),
                  phone: String(fd.get("phone") || ""),
                  email: String(fd.get("email") || "") || undefined,
                  city: String(fd.get("city") || ""),
                  area: String(fd.get("area") || ""),
                  address: String(fd.get("address") || ""),
                  landmark: String(fd.get("landmark") || "") || undefined,
                  notes: String(fd.get("notes") || "") || undefined,
                },
                items: detailed.map((d) => itemFromProduct(d.product, d.qty, d.size)),
                subtotal,
                delivery: DELIVERY,
                total: subtotal + DELIVERY,
              });
              setPlaced(order);
              clear();
              window.scrollTo({ top: 0 });
            } catch (err) {
              toast.error(
                `Couldn't place order: ${err instanceof Error ? err.message : String(err)}`,
              );
            } finally {
              setSubmitting(false);
            }
          }}
          className="space-y-8"
        >
          <div className="rounded-md border border-border bg-background p-8">
            <h2 className="font-serif text-2xl">Delivery details</h2>
            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              <Field label="Full Name" name="name" required />
              <Field label="Phone Number" name="phone" type="tel" required pattern="[+0-9\s]{7,}" />
              <Field label="City" name="city" required />
              <Field label="Area / District" name="area" required />
              <div className="sm:col-span-2">
                <Field label="Full Address" name="address" required />
              </div>
              <Field label="Email (optional)" name="email" type="email" />
              <Field label="Landmark (optional)" name="landmark" />
              <div className="sm:col-span-2">
                <label className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
                  Order Notes
                </label>
                <textarea
                  name="notes"
                  rows={3}
                  className="mt-1.5 w-full rounded-md border border-border bg-background p-3 text-sm focus:border-foreground/50 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="rounded-md border border-border bg-background p-8">
            <h2 className="font-serif text-2xl">Payment</h2>
            <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-md border border-foreground bg-secondary p-5">
              <input
                type="radio"
                name="payment"
                defaultChecked
                className="mt-1 accent-foreground"
              />
              <div>
                <div className="font-medium">Cash on Delivery</div>
                <p className="text-sm text-muted-foreground">
                  Pay when your order arrives at your door.
                </p>
              </div>
            </label>
          </div>
        </form>

        <aside className="rounded-md border border-border bg-background p-8 h-fit lg:sticky lg:top-24">
          <h2 className="font-serif text-2xl">Order summary</h2>

          {detailed.length === 0 ? (
            <p className="mt-6 text-sm text-muted-foreground">
              Your cart is empty.{" "}
              <Link to="/shop" className="underline">
                Continue shopping →
              </Link>
            </p>
          ) : (
            <>
              <ul className="mt-6 divide-y divide-border">
                {detailed.map(({ product, qty, size, lineTotal }) => (
                  <li key={`${product.slug}${size ? `-${size}` : ""}`} className="flex gap-3 py-4">
                    <img
                      src={product.image}
                      alt={product.name}
                      className="h-16 w-16 rounded-md object-cover"
                    />
                    <div className="flex-1">
                      <div className="flex justify-between gap-2 text-sm font-medium">
                        <span>{product.name}</span>
                        <span>{price(lineTotal)}</span>
                      </div>
                      <span className="text-xs text-muted-foreground">
                        {product.categoryLabel}
                        {size ? ` · ${size}` : ""}
                      </span>
                      <div className="mt-2 flex items-center justify-between">
                        <div className="inline-flex items-center rounded-full border border-border">
                          <button
                            type="button"
                            onClick={() => setQty(product.slug, qty - 1, size)}
                            className="p-1.5"
                          >
                            <Minus size={12} />
                          </button>
                          <span className="px-2 text-xs">{qty}</span>
                          <button
                            type="button"
                            onClick={() => setQty(product.slug, qty + 1, size)}
                            className="p-1.5"
                          >
                            <Plus size={12} />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => remove(product.slug, size)}
                          className="text-muted-foreground hover:text-foreground"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>

              <dl className="mt-6 space-y-2 border-t border-border pt-4 text-sm">
                <div className="flex justify-between">
                  <dt>Subtotal</dt>
                  <dd>{price(subtotal)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt>Delivery</dt>
                  <dd>{price(DELIVERY)}</dd>
                </div>
                <div className="flex justify-between border-t border-border pt-3 font-serif text-lg">
                  <dt>Total</dt>
                  <dd>{price(subtotal + DELIVERY)}</dd>
                </div>
              </dl>

              <button
                form="order-form"
                type="submit"
                disabled={submitting}
                className="mt-6 w-full rounded-full bg-foreground py-3 text-xs uppercase tracking-[0.2em] text-background hover:bg-foreground/90 disabled:opacity-60"
              >
                {submitting ? "Placing Order…" : "Confirm Order"}
              </button>
              <p className="mt-3 text-center text-xs text-muted-foreground">
                Cash on delivery · No card needed
              </p>
            </>
          )}
        </aside>
      </div>
    </>
  );
}

function Field({
  label,
  name,
  type = "text",
  required,
  pattern,
}: {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
  pattern?: string;
}) {
  return (
    <div className="grid gap-1.5">
      <label className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
        {label}
        {required && " *"}
      </label>
      <input
        name={name}
        type={type}
        required={required}
        pattern={pattern}
        className="rounded-md border border-border bg-background p-3 text-sm focus:border-foreground/50 focus:outline-none"
      />
    </div>
  );
}
