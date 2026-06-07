import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { z } from "zod";
import { useProducts, useCategories } from "@/lib/content";
import { ProductCard } from "@/components/site/ProductCard";

const search = z.object({
  cat: z.string().optional(),
  sort: z.enum(["featured", "newest", "best"]).optional(),
});

type SearchParams = z.infer<typeof search>;

export const Route = createFileRoute("/shop")({
  validateSearch: search,
  head: () => ({
    meta: [
      { title: "Shop — Zeina Natural Products" },
      { name: "description", content: "Browse our natural skin, hair and body care collection." },
    ],
  }),
  component: Shop,
});

function Shop() {
  const { cat, sort } = Route.useSearch();
  const navigate = useNavigate({ from: "/shop" });
  const products = useProducts();
  const categories = useCategories();
  const filters: { id?: string; label: string }[] = [
    { label: "All" },
    ...categories.map((c) => ({ id: c.id, label: c.label })),
  ];
  let list = cat ? products.filter((p) => p.category === cat) : products;
  if (sort === "best")
    list = [...list].sort((a, b) => Number(!!b.bestseller) - Number(!!a.bestseller));

  return (
    <>
      <section className="bg-secondary/50">
        <div className="container-zeina py-16 text-center">
          <span className="eyebrow">Shop</span>
          <h1 className="mt-3 font-serif text-5xl md:text-6xl">Our Collection</h1>
          <p className="mx-auto mt-4 max-w-xl text-muted-foreground">
            Gentle, natural products thoughtfully formulated for everyday care.
          </p>
        </div>
      </section>

      <div className="container-zeina py-12">
        <div className="mb-10 flex flex-col items-center justify-between gap-4 sm:flex-row">
          <div className="flex flex-wrap gap-2">
            {filters.map((f) => {
              const active = (cat ?? undefined) === f.id;
              return (
                <Link
                  key={f.label}
                  to="/shop"
                  search={{ cat: f.id, sort } satisfies SearchParams}
                  className={`rounded-full border px-4 py-2 text-xs uppercase tracking-[0.18em] transition ${
                    active
                      ? "border-foreground bg-foreground text-background"
                      : "border-border text-foreground/70 hover:border-foreground/40"
                  }`}
                >
                  {f.label}
                </Link>
              );
            })}
          </div>
          <select
            value={sort ?? "featured"}
            onChange={(e) =>
              navigate({ search: { cat, sort: e.target.value as SearchParams["sort"] } })
            }
            className="rounded-md border border-border bg-background px-3 py-2 text-sm"
          >
            <option value="featured">Featured</option>
            <option value="newest">Newest</option>
            <option value="best">Best Selling</option>
          </select>
        </div>

        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((p) => (
            <ProductCard key={p.slug} product={p} />
          ))}
        </div>
      </div>
    </>
  );
}
