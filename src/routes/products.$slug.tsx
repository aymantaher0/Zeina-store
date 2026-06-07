import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Minus, Plus, ShieldCheck, Truck, Leaf, ChevronRight, Home } from "lucide-react";
import { useProduct, useProducts } from "@/lib/content";
import { useCart } from "@/lib/cart";
import { usePrice } from "@/lib/currency";
import { ProductCard } from "@/components/site/ProductCard";
import { toast } from "sonner";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

export const Route = createFileRoute("/products/$slug")({
  head: () => ({
    meta: [{ title: "Product — Zeina" }],
  }),
  notFoundComponent: () => (
    <div className="container-zeina py-32 text-center">
      <h1 className="font-serif text-4xl">Product not found</h1>
      <Link to="/shop" className="mt-6 inline-block underline">
        Back to shop
      </Link>
    </div>
  ),
  component: ProductPage,
});

function ProductPage() {
  const { slug } = Route.useParams();
  const product = useProduct(slug);
  const products = useProducts();
  const { add } = useCart();
  const price = usePrice();
  const [qty, setQty] = useState(1);
  const [selectedSize, setSelectedSize] = useState<string>("");

  if (!product) {
    return (
      <div className="container-zeina py-32 text-center">
        <h1 className="font-serif text-4xl">Product not found</h1>
        <Link to="/shop" className="mt-6 inline-block underline">
          Back to shop
        </Link>
      </div>
    );
  }

  const related = products
    .filter((p) => p.category === product.category && p.slug !== product.slug)
    .slice(0, 3);

  const activeSize = product.sizes.find((s) => s.label === selectedSize);
  const displayPrice = activeSize?.price ?? product.sizes[0]?.price ?? product.price;

  return (
    <>
      <nav aria-label="Breadcrumb" className="container-zeina py-6">
        <ol className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <li>
            <Link
              to="/"
              className="flex items-center gap-1 hover:text-foreground transition-colors"
            >
              <Home size={12} />
              <span>Home</span>
            </Link>
          </li>
          <li>
            <ChevronRight size={12} />
          </li>
          <li>
            <Link to="/shop" className="hover:text-foreground transition-colors">
              Shop
            </Link>
          </li>
          <li>
            <ChevronRight size={12} />
          </li>
          <li className="text-foreground font-medium truncate max-w-[200px] sm:max-w-xs">
            {product.name}
          </li>
        </ol>
      </nav>

      <div className="container-zeina grid gap-12 pb-16 md:grid-cols-2">
        <div className="overflow-hidden rounded-md bg-secondary">
          <img
            src={product.image}
            alt={product.name}
            className="aspect-square w-full object-cover"
          />
        </div>

        <div>
          <span className="eyebrow">{product.categoryLabel}</span>
          <h1 className="mt-3 font-serif text-4xl md:text-5xl">{product.name}</h1>
          <p className="mt-4 text-muted-foreground">{product.description}</p>
          <p className="mt-6 font-serif text-3xl">
            {product.sizes.length > 1 && !activeSize && (
              <span className="mr-1 text-base text-muted-foreground">From</span>
            )}
            {price(displayPrice)}
          </p>
          {product.sizes.length > 0 && (
            <div className="mt-5">
              <span className="eyebrow mb-2 block">Select Size</span>
              <div className="flex flex-wrap gap-2">
                {product.sizes.map((s) => {
                  const active = s.label === selectedSize;
                  return (
                    <button
                      key={s.label}
                      type="button"
                      onClick={() => setSelectedSize(s.label)}
                      aria-pressed={active}
                      className={`rounded-full border px-4 py-2 text-sm transition ${
                        active
                          ? "border-foreground bg-foreground text-background"
                          : "border-border bg-background text-foreground hover:border-foreground/50"
                      }`}
                    >
                      <span>{s.label}</span>
                      <span className={active ? "ml-2 text-background/80" : "ml-2 text-muted-foreground"}>
                        {price(s.price)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <div className="inline-flex items-center rounded-full border border-border">
              <button
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="p-3"
                aria-label="Decrease"
              >
                <Minus size={14} />
              </button>
              <span className="w-8 text-center text-sm">{qty}</span>
              <button onClick={() => setQty((q) => q + 1)} className="p-3" aria-label="Increase">
                <Plus size={14} />
              </button>
            </div>
            <button
              onClick={() => {
                if (product.sizes.length > 0 && !selectedSize) {
                  toast.error("Please select a size first");
                  return;
                }
                add(product.slug, qty, selectedSize || undefined);
                toast.success(
                  `${product.name}${selectedSize ? ` (${selectedSize})` : ""} added to cart`,
                );
              }}
              className="rounded-full border border-foreground px-6 py-3 text-xs uppercase tracking-[0.2em] text-foreground hover:bg-foreground hover:text-background"
            >
              Add to Cart
            </button>
            <Link
              to="/checkout"
              onClick={() => add(product.slug, qty)}
              className="rounded-full bg-foreground px-6 py-3 text-xs uppercase tracking-[0.2em] text-background hover:bg-foreground/90"
            >
              Order Now
            </Link>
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

          <div className="mt-8">
            <h3 className="eyebrow mb-3">Key Benefits</h3>
            <ul className="grid grid-cols-2 gap-2 text-sm">
              {product.benefits.map((b: string) => (
                <li key={b} className="flex items-start gap-2">
                  <span className="mt-1 h-1.5 w-1.5 rounded-full bg-taupe" />
                  {b}
                </li>
              ))}
            </ul>
          </div>

          <Accordion type="single" collapsible className="mt-10">
            <AccordionItem value="ingredients">
              <AccordionTrigger>Ingredients</AccordionTrigger>
              <AccordionContent>{product.ingredients.join(" · ")}</AccordionContent>
            </AccordionItem>
            <AccordionItem value="use">
              <AccordionTrigger>How to use</AccordionTrigger>
              <AccordionContent>{product.howToUse}</AccordionContent>
            </AccordionItem>
            <AccordionItem value="suitable">
              <AccordionTrigger>Suitable for</AccordionTrigger>
              <AccordionContent>{product.suitableFor}</AccordionContent>
            </AccordionItem>
            <AccordionItem value="ship">
              <AccordionTrigger>Shipping & Returns</AccordionTrigger>
              <AccordionContent>
                Cash on delivery available. Free returns within 7 days.
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>
      </div>

      {related.length > 0 && (
        <section className="container-zeina py-16">
          <h2 className="mb-10 font-serif text-3xl">You may also love</h2>
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((p) => (
              <ProductCard key={p.slug} product={p} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}
