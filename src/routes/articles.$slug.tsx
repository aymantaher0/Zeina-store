import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronRight, Home } from "lucide-react";
import { useArticle, useArticles } from "@/lib/content";

export const Route = createFileRoute("/articles/$slug")({
  head: () => ({
    meta: [{ title: "Article — Zeina" }],
  }),
  notFoundComponent: () => (
    <div className="container-zeina py-32 text-center">
      <h1 className="font-serif text-4xl">Article not found</h1>
      <Link to="/articles" className="mt-6 inline-block underline">
        Back to articles
      </Link>
    </div>
  ),
  component: ArticlePage,
});

function ArticlePage() {
  const { slug } = Route.useParams();
  const article = useArticle(slug);
  const articles = useArticles();

  if (!article) {
    return (
      <div className="container-zeina py-32 text-center">
        <h1 className="font-serif text-4xl">Article not found</h1>
        <Link to="/articles" className="mt-6 inline-block underline">
          Back to articles
        </Link>
      </div>
    );
  }

  const related = articles.filter((a) => a.slug !== article.slug).slice(0, 3);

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
            <Link to="/articles" className="hover:text-foreground transition-colors">
              Articles
            </Link>
          </li>
          <li>
            <ChevronRight size={12} />
          </li>
          <li className="text-foreground font-medium truncate max-w-[200px] sm:max-w-xs">
            {article.title}
          </li>
        </ol>
      </nav>

      <article className="container-zeina max-w-3xl pb-16">
        <span className="eyebrow">{article.tag}</span>
        <h1 className="mt-3 font-serif text-4xl leading-tight md:text-5xl">{article.title}</h1>
        {article.readTime && (
          <p className="mt-3 text-xs uppercase tracking-[0.22em] text-muted-foreground">
            {article.readTime}
          </p>
        )}
        <img
          src={article.image}
          alt={article.title}
          className="mt-8 aspect-[5/3] w-full rounded-md object-cover"
        />

        <div className="prose prose-neutral mt-10 max-w-none space-y-5 text-base leading-relaxed text-foreground/85">
          {article.content?.map((p: string, i: number) => (
            <p key={i}>{p}</p>
          ))}
        </div>

        <div className="mt-12 border-t border-border pt-8">
          <Link
            to="/articles"
            className="text-xs uppercase tracking-[0.22em] text-foreground/80 hover:text-foreground"
          >
            ← Back to all articles
          </Link>
        </div>
      </article>

      {related.length > 0 && (
        <section className="bg-secondary/40">
          <div className="container-zeina py-16">
            <h2 className="mb-10 font-serif text-3xl">Continue reading</h2>
            <div className="grid gap-10 md:grid-cols-3">
              {related.map((a) => (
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
                  <h3 className="mt-2 font-serif text-xl">
                    <Link
                      to="/articles/$slug"
                      params={{ slug: a.slug }}
                      className="hover:underline"
                    >
                      {a.title}
                    </Link>
                  </h3>
                  <p className="mt-2 text-sm text-muted-foreground">{a.excerpt}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
