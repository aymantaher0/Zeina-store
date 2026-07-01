import { Link } from "@tanstack/react-router";
import { ShoppingBag, ArrowRight } from "lucide-react";
import { toast } from "sonner";

import type { Bundle } from "@/lib/bundles";
import { useCart } from "@/lib/cart";
import { usePrice } from "@/lib/currency";

/** Public bundle card — WIDE horizontal layout (image left, details right) like a
 *  product detail card: code, name, description, the products it includes, price
 *  and an "Add to cart" CTA. Shared by the /bundles page and the homepage bundle
 *  section. Uses the project's existing color tokens / button styles. */
export function BundleCard({ bundle }: { bundle: Bundle }) {
  const price = usePrice();
  const { add } = useCart();
  const hasDiscount = bundle.originalPrice > bundle.bundlePrice;
  // Short, stable, human-readable code derived from the bundle id (e.g. "5AA38831").
  const code = bundle.id.replace(/-/g, "").slice(0, 8).toUpperCase();

  // "Add to cart" adds every product in the bundle (the cart is product-based).
  const addBundle = () => {
    if (bundle.products.length === 0) {
      toast.error("This bundle has no products yet");
      return;
    }
    bundle.products.forEach((p) => add(p.productSlug, 1));
    toast.success(`${bundle.name} added to cart`);
  };

  return (
    <article className="group grid overflow-hidden rounded-2xl border border-border bg-background shadow-sm sm:grid-cols-[minmax(0,40%)_1fr]">
      {/* Image (left) */}
      <Link
        to="/bundles/$id"
        params={{ id: bundle.id }}
        className="relative block overflow-hidden bg-secondary"
        aria-label={bundle.name}
      >
        {bundle.image ? (
          <img
            src={bundle.image}
            alt={bundle.name}
            loading="lazy"
            className="h-full min-h-[260px] w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full min-h-[260px] w-full items-center justify-center text-xs text-muted-foreground">
            No image
          </div>
        )}
        {hasDiscount && (
          <span className="absolute left-3 top-3 rounded-full bg-background/90 px-3 py-1 text-[0.65rem] uppercase tracking-widest text-foreground/80">
            Bundle
          </span>
        )}
      </Link>

      {/* Details (right) */}
      <div className="flex flex-col p-6 sm:p-8">
        <span className="text-xs uppercase tracking-widest text-muted-foreground">
          Code #{code}
        </span>
        <h3 className="mt-1 font-serif text-2xl text-foreground md:text-3xl">
          <Link
            to="/bundles/$id"
            params={{ id: bundle.id }}
            className="underline-offset-4 hover:underline"
          >
            {bundle.name}
          </Link>
        </h3>

        {bundle.description && (
          <>
            <span className="eyebrow mt-4">Description</span>
            <p className="mt-1 text-sm text-muted-foreground line-clamp-2">{bundle.description}</p>
          </>
        )}

        {/* Included products — the bundle equivalent of "product options". */}
        <span className="eyebrow mt-4">Includes {bundle.products.length} products</span>
        <div className="mt-2 flex flex-wrap gap-2">
          {bundle.products.map((p) => (
            <span
              key={p.productSlug}
              className="inline-flex items-center gap-2 rounded-full bg-secondary px-3 py-1 text-xs"
            >
              {p.image && (
                <img src={p.image} alt="" className="h-5 w-5 rounded-full object-cover" />
              )}
              {p.name}
            </span>
          ))}
        </div>

        {/* Price + CTAs */}
        <div className="mt-auto flex flex-wrap items-center justify-between gap-4 pt-6">
          <div className="font-serif">
            {hasDiscount && (
              <span className="mr-2 text-base text-muted-foreground line-through">
                {price(bundle.originalPrice)}
              </span>
            )}
            <span className="text-3xl">{price(bundle.bundlePrice)}</span>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/bundles/$id"
              params={{ id: bundle.id }}
              className="inline-flex items-center gap-1 text-xs uppercase tracking-widest text-foreground/80 underline-offset-4 hover:underline"
            >
              View bundle <ArrowRight size={14} />
            </Link>
            <button
              onClick={addBundle}
              className="inline-flex items-center gap-2 rounded-full bg-foreground px-6 py-3 text-xs uppercase tracking-[0.2em] text-background hover:bg-foreground/90"
            >
              <ShoppingBag size={14} /> Add to cart
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
