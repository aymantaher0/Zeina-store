import { Link } from "@tanstack/react-router";
import type { Product } from "@/lib/content";
import { useCart } from "@/lib/cart";
import { usePrice } from "@/lib/currency";
import { toast } from "sonner";

export function ProductCard({ product }: { product: Product }) {
  const { add } = useCart();
  const price = usePrice();
  return (
    <article className="group flex flex-col">
      <Link
        to="/products/$slug"
        params={{ slug: product.slug }}
        className="relative block overflow-hidden rounded-md bg-secondary"
      >
        <img
          src={product.image}
          alt={product.name}
          loading="lazy"
          width={800}
          height={800}
          className="aspect-square w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
        />
        {product.bestseller && (
          <span className="absolute left-3 top-3 rounded-full bg-background/90 px-3 py-1 text-[0.65rem] uppercase tracking-widest text-foreground/80">
            Bestseller
          </span>
        )}
      </Link>
      <div className="mt-4 flex flex-col gap-1">
        <span className="eyebrow">{product.categoryLabel}</span>
        <h3 className="font-serif text-xl text-foreground">
          <Link to="/products/$slug" params={{ slug: product.slug }}>
            {product.name}
          </Link>
        </h3>
        <p className="text-sm text-muted-foreground line-clamp-2">{product.short}</p>
        <div className="mt-3 flex items-center justify-between">
          <span className="font-serif text-lg">
            {product.sizes.length > 1 && (
              <span className="mr-1 text-sm text-muted-foreground">From</span>
            )}
            {price(product.sizes[0]?.price ?? product.price)}
          </span>
          <button
            onClick={() => {
              add(product.slug, 1, product.sizes[0]?.label);
              toast.success(`${product.name} added to cart`);
            }}
            className="text-xs uppercase tracking-widest text-foreground/80 underline-offset-4 hover:underline"
          >
            Add to cart
          </button>
        </div>
      </div>
    </article>
  );
}
