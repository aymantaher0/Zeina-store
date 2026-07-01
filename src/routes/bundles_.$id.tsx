import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronRight, Home, Plus, ShoppingBag, ShieldCheck, Truck, Leaf } from "lucide-react";
import { toast } from "sonner";

import { useBundles } from "@/lib/bundles";
import { useCart } from "@/lib/cart";
import { usePrice } from "@/lib/currency";
import { useSiteSettings, waLink } from "@/lib/site-settings";

export const Route = createFileRoute("/bundles_/$id")({
  head: () => ({
    meta: [{ title: "Bundle — Zeina Natural Products" }],
  }),
  notFoundComponent: NotFound,
  component: BundleDetailPage,
});

function NotFound() {
  return (
    <div className="container-zeina py-32 text-center">
      <h1 className="font-serif text-4xl">Bundle not found</h1>
      <Link to="/bundles" className="mt-6 inline-block underline">
        Back to bundles
      </Link>
    </div>
  );
}

function BundleDetailPage() {
  const { id } = Route.useParams();
  const { bundles } = useBundles();
  const { add } = useCart();
  const price = usePrice();
  const { settings } = useSiteSettings();

  const bundle = bundles.find((b) => b.id === id);
  if (!bundle) return <NotFound />;

  const hasDiscount = bundle.originalPrice > bundle.bundlePrice;
  const savings = bundle.originalPrice - bundle.bundlePrice;
  // Sum of the included products at their individual prices (informational).
  const itemsTotal = bundle.products.reduce((s, p) => s + p.price, 0);
  const code = bundle.id.replace(/-/g, "").slice(0, 8).toUpperCase();
  const orderMessage = `Hi! I'd like to order the "${bundle.name}" bundle (${price(
    bundle.bundlePrice,
  )}).`;

  const addWholeBundle = () => {
    if (bundle.products.length === 0) {
      toast.error("This bundle has no products yet");
      return;
    }
    bundle.products.forEach((p) => add(p.productSlug, 1));
    toast.success(`${bundle.name} added to cart`);
  };

  return (
    <>
      <nav aria-label="Breadcrumb" className="container-zeina py-6">
        <ol className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <li>
            <Link
              to="/"
              className="flex items-center gap-1 transition-colors hover:text-foreground"
            >
              <Home size={12} />
              <span>Home</span>
            </Link>
          </li>
          <li>
            <ChevronRight size={12} />
          </li>
          <li>
            <Link to="/bundles" className="transition-colors hover:text-foreground">
              Bundles
            </Link>
          </li>
          <li>
            <ChevronRight size={12} />
          </li>
          <li className="max-w-[200px] truncate font-medium text-foreground sm:max-w-xs">
            {bundle.name}
          </li>
        </ol>
      </nav>

      <div className="container-zeina grid gap-12 pb-16 md:grid-cols-2">
        {/* Image */}
        <div className="overflow-hidden rounded-md bg-secondary">
          {bundle.image ? (
            <img
              src={bundle.image}
              alt={bundle.name}
              className="aspect-square w-full object-cover"
            />
          ) : (
            <div className="flex aspect-square w-full items-center justify-center text-xs text-muted-foreground">
              No image
            </div>
          )}
        </div>

        {/* Details */}
        <div>
          <span className="text-xs uppercase tracking-widest text-muted-foreground">
            Code #{code}
          </span>
          <h1 className="mt-2 font-serif text-4xl md:text-5xl">{bundle.name}</h1>
          {bundle.description && <p className="mt-4 text-muted-foreground">{bundle.description}</p>}

          <p className="mt-6 font-serif text-3xl">
            {hasDiscount && (
              <span className="mr-3 text-xl text-muted-foreground line-through">
                {price(bundle.originalPrice)}
              </span>
            )}
            {price(bundle.bundlePrice)}
          </p>
          {savings > 0 && (
            <p className="mt-1 text-sm text-muted-foreground">
              You save {price(savings)} versus buying separately.
            </p>
          )}

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <button
              onClick={addWholeBundle}
              className="inline-flex items-center gap-2 rounded-full bg-foreground px-6 py-3 text-xs uppercase tracking-[0.2em] text-background hover:bg-foreground/90"
            >
              <ShoppingBag size={14} /> Add bundle to cart
            </button>
            <Link
              to="/checkout"
              onClick={addWholeBundle}
              className="rounded-full border border-foreground px-6 py-3 text-xs uppercase tracking-[0.2em] text-foreground hover:bg-foreground hover:text-background"
            >
              Order Now
            </Link>
            <a
              href={waLink(settings.whatsapp, orderMessage)}
              target="_blank"
              rel="noreferrer"
              className="text-xs uppercase tracking-widest text-foreground/80 underline-offset-4 hover:underline"
            >
              Order via WhatsApp
            </a>
          </div>

          <div className="mt-8 grid gap-3 text-xs text-muted-foreground sm:grid-cols-3">
            <span className="flex items-center gap-2">
              <Leaf size={14} /> 100% Natural
            </span>
            <span className="flex items-center gap-2">
              <ShieldCheck size={14} /> Chemical-free
            </span>
            <span className="flex items-center gap-2">
              <Truck size={14} /> Cash on Delivery
            </span>
          </div>
        </div>
      </div>

      {/* Included products with pricing + per-product add to cart */}
      <section className="container-zeina pb-20">
        <h2 className="mb-2 font-serif text-3xl">What's inside</h2>
        <p className="mb-8 text-sm text-muted-foreground">
          {bundle.products.length} products · {price(itemsTotal)} if bought separately
        </p>

        <div className="divide-y divide-border rounded-md border border-border">
          {bundle.products.map((p) => (
            <div key={p.productSlug} className="flex items-center gap-4 p-4">
              <Link
                to="/products/$slug"
                params={{ slug: p.productSlug }}
                className="h-16 w-16 shrink-0 overflow-hidden rounded-md bg-secondary"
              >
                {p.image ? (
                  <img src={p.image} alt={p.name} className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-[0.6rem] text-muted-foreground">
                    No image
                  </div>
                )}
              </Link>
              <div className="min-w-0 flex-1">
                <Link
                  to="/products/$slug"
                  params={{ slug: p.productSlug }}
                  className="font-medium underline-offset-4 hover:underline"
                >
                  {p.name}
                </Link>
                <p className="text-sm text-muted-foreground">{price(p.price)}</p>
              </div>
              <button
                onClick={() => {
                  add(p.productSlug, 1);
                  toast.success(`${p.name} added to cart`);
                }}
                className="inline-flex items-center gap-1 rounded-full border border-border px-4 py-2 text-xs uppercase tracking-widest hover:border-foreground/50"
              >
                <Plus size={12} /> Add
              </button>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
