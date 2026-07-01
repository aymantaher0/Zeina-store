import { createFileRoute } from "@tanstack/react-router";

import { useBundles } from "@/lib/bundles";
import { BundleCard } from "@/components/site/BundleCard";

export const Route = createFileRoute("/bundles")({
  head: () => ({
    meta: [
      { title: "Bundles — Zeina Natural Products" },
      {
        name: "description",
        content: "Curated product bundles at a special price. Cash on delivery available.",
      },
    ],
  }),
  component: Bundles,
});

function Bundles() {
  const { bundles } = useBundles();

  return (
    <>
      <section className="bg-secondary/50">
        <div className="container-zeina py-16 text-center">
          <span className="eyebrow">Bundles</span>
          <h1 className="mt-3 font-serif text-5xl md:text-6xl">Curated Sets</h1>
          <p className="mx-auto mt-4 max-w-xl text-muted-foreground">
            Thoughtfully paired rituals at a special bundle price.
          </p>
        </div>
      </section>

      <div className="container-zeina py-12">
        {bundles.length === 0 ? (
          <p className="py-16 text-center text-muted-foreground">
            No bundles available right now — please check back soon.
          </p>
        ) : (
          <div className="mx-auto max-w-4xl space-y-8">
            {bundles.map((b) => (
              <BundleCard key={b.id} bundle={b} />
            ))}
          </div>
        )}
      </div>
    </>
  );
}
