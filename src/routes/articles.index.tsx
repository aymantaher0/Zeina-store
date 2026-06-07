import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useArticles } from "@/lib/content";

export const Route = createFileRoute("/articles/")({
  head: () => ({
    meta: [
      { title: "Tips & Articles — Zeina" },
      { name: "description", content: "Natural beauty tips, rituals and ingredient stories." },
    ],
  }),
  component: Articles,
});

const tags = ["All", "Skin Tips", "Rituals", "Body", "Ingredients"];

function Articles() {
  const [tag, setTag] = useState<string>("All");
  const articles = useArticles();
  const list = tag === "All" ? articles : articles.filter((a) => a.tag === tag);
  return (
    <>
      <section className="bg-secondary/50">
        <div className="container-zeina py-16 text-center">
          <span className="eyebrow">Journal</span>
          <h1 className="mt-3 font-serif text-5xl md:text-6xl">Tips & Articles</h1>
          <p className="mx-auto mt-4 max-w-xl text-muted-foreground">
            Slow rituals, ingredient stories and gentle advice for natural beauty.
          </p>
        </div>
      </section>

      <div className="container-zeina py-12">
        <div className="mb-10 flex flex-wrap justify-center gap-2">
          {tags.map((t) => (
            <button
              key={t}
              onClick={() => setTag(t)}
              className={`rounded-full border px-4 py-2 text-xs uppercase tracking-[0.18em] ${
                tag === t
                  ? "border-foreground bg-foreground text-background"
                  : "border-border text-foreground/70 hover:border-foreground/40"
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {list.length === 0 ? (
          <p className="py-16 text-center text-sm text-muted-foreground">
            No articles yet under this tag.
          </p>
        ) : (
          <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-3">
            {list.map((a) => (
              <article key={a.slug} className="group">
                <Link
                  to="/articles/$slug"
                  params={{ slug: a.slug }}
                  className="block overflow-hidden rounded-md"
                >
                  <img
                    src={a.image}
                    alt={a.title}
                    loading="lazy"
                    className="aspect-[5/4] w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                  />
                </Link>
                <span className="eyebrow mt-5 block">{a.tag}</span>
                <h3 className="mt-2 font-serif text-2xl">
                  <Link to="/articles/$slug" params={{ slug: a.slug }} className="hover:underline">
                    {a.title}
                  </Link>
                </h3>
                <p className="mt-2 text-sm text-muted-foreground">{a.excerpt}</p>
                <Link
                  to="/articles/$slug"
                  params={{ slug: a.slug }}
                  className="mt-4 inline-block text-xs uppercase tracking-[0.22em] text-foreground/80 hover:text-foreground"
                >
                  Read More →
                </Link>
              </article>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
