import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight, Leaf, ShieldCheck, Truck } from "lucide-react";
import { useProducts, useArticles, useCategories, useReviews } from "@/lib/content";
import { useHomepage, WHY_ICONS, type HeroSlide } from "@/lib/homepage";
import { useSiteSettings, waLink } from "@/lib/site-settings";
import { useBundles } from "@/lib/bundles"; // added: bundles section
import { ProductCard } from "@/components/site/ProductCard";
import { BundleCard } from "@/components/site/BundleCard"; // added: bundles section

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Zeina Natural Products — Pure Care for Skin, Hair & Body" },
      {
        name: "description",
        content:
          "Natural skin, hair and body care made with gentle ingredients. Cash on delivery available.",
      },
    ],
  }),
  component: Home,
});

function Home() {
  const products = useProducts();
  const articles = useArticles();
  const categories = useCategories();
  const reviews = useReviews();
  const { settings } = useSiteSettings();
  const { content } = useHomepage();
  const { heroSlides, whyCards, cta, sections } = content;
  const featured = products.filter((p) => p.featured);
  // added: homepage bundle section — shows only the first active bundle, with a
  // visibility toggle + editable title (both from the durable site settings).
  const { bundles, showBundles, bundlesTitle } = useBundles();
  const firstBundle = bundles[0];

  return (
    <>
      <Hero slides={heroSlides} />

      {sections.bestSellers && (
        <Section
          eyebrow="Best Sellers"
          title="Loved by our community"
          subtitle="A handful of our most cherished rituals — gentle formulas that have become daily favourites."
        >
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
            {featured.slice(0, 4).map((p) => (
              <ProductCard key={p.slug} product={p} />
            ))}
          </div>
          <div className="mt-12 text-center">
            <Link
              to="/shop"
              className="inline-flex items-center gap-2 text-sm uppercase tracking-[0.22em] text-foreground/80 hover:text-foreground"
            >
              View all products <ArrowRight size={14} />
            </Link>
          </div>
        </Section>
      )}

      {/* added: bundle section — moved to sit directly after Best Sellers. Hidden
          entirely (no empty space) when the toggle is off or there is no active
          bundle. Shows only the first active bundle plus a "See all bundles" link. */}
      {showBundles && firstBundle && (
        <Section eyebrow="Bundles" title={bundlesTitle}>
          <div className="mx-auto max-w-4xl">
            <BundleCard bundle={firstBundle} />
          </div>
          <div className="mt-12 text-center">
            <Link
              to="/bundles"
              className="inline-flex items-center gap-2 text-sm uppercase tracking-[0.22em] text-foreground/80 hover:text-foreground"
            >
              See all bundles <ArrowRight size={14} />
            </Link>
          </div>
        </Section>
      )}

      {sections.categories && categories.length > 0 && (
        <Section eyebrow="Shop by Category" title="Find your everyday ritual">
          <CategorySlider categories={categories} />
        </Section>
      )}

      {sections.whyZeina && (
        <section className="bg-secondary/60">
          <div className="container-zeina py-20">
            <div className="mx-auto max-w-2xl text-center">
              <span className="eyebrow">Why Zeina</span>
              <h2 className="mt-3 font-serif text-4xl md:text-5xl">A promise of pure care</h2>
              <p className="mt-4 text-muted-foreground">
                Every Zeina product is thoughtfully formulated to be gentle, effective and honestly
                natural.
              </p>
            </div>
            <div className="mt-14 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {whyCards.map((f) => {
                const Icon = WHY_ICONS[f.icon] ?? Leaf;
                return (
                  <div key={f.id} className="rounded-md border border-border bg-background p-7">
                    <Icon className="text-taupe" size={22} />
                    <h3 className="mt-4 font-serif text-xl">{f.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{f.text}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {sections.articles && (
        <Section eyebrow="Tips & Articles" title="Slow rituals & natural wisdom">
          <div className="grid gap-8 md:grid-cols-3">
            {articles.map((a) => (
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
                <h3 className="mt-2 font-serif text-2xl leading-snug">
                  <Link to="/articles/$slug" params={{ slug: a.slug }} className="hover:underline">
                    {a.title}
                  </Link>
                </h3>
                <p className="mt-2 text-sm text-muted-foreground">{a.excerpt}</p>
                <Link
                  to="/articles/$slug"
                  params={{ slug: a.slug }}
                  className="mt-4 inline-flex items-center gap-2 text-xs uppercase tracking-[0.22em] text-foreground/80 hover:text-foreground"
                >
                  Read More <ArrowRight size={14} />
                </Link>
              </article>
            ))}
          </div>
        </Section>
      )}

      {sections.reviews && (
        <section className="bg-cream/40">
          <div className="container-zeina py-20">
            <div className="mx-auto max-w-2xl text-center">
              <span className="eyebrow">Loved by women like you</span>
              <h2 className="mt-3 font-serif text-4xl md:text-5xl">Words from our community</h2>
            </div>
            <div className="mt-14 grid gap-6 md:grid-cols-3">
              {reviews.map((r) => (
                <figure key={r.id} className="rounded-md border border-border bg-background p-7">
                  <div className="flex gap-0.5 text-gold">
                    {Array.from({ length: r.rating }).map((_, i) => (
                      <span key={i} className="text-[1.05rem]" style={{ color: "var(--gold)" }}>
                        ★
                      </span>
                    ))}
                  </div>
                  <blockquote className="mt-4 font-serif text-xl leading-snug text-foreground">
                    “{r.text}”
                  </blockquote>
                  <figcaption className="mt-5 text-sm text-muted-foreground">— {r.name}</figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>
      )}

      {sections.cta && (
        <section className="bg-foreground text-background">
          <div className="container-zeina grid items-center gap-8 py-16 md:grid-cols-[1fr_auto]">
            <div>
              <h2 className="font-serif text-3xl md:text-4xl">{cta.heading}</h2>
              <p className="mt-3 max-w-xl text-sm text-background/75">{cta.text}</p>
            </div>
            <div className="flex flex-wrap gap-3">
              {cta.primaryLabel && (
                <a
                  href={cta.primaryLink}
                  className="rounded-full bg-background px-6 py-3 text-sm text-foreground hover:bg-background/90"
                >
                  {cta.primaryLabel}
                </a>
              )}
              {cta.secondaryLabel && (
                <a
                  href={cta.secondaryLink}
                  className="rounded-full border border-background/40 px-6 py-3 text-sm hover:bg-background/10"
                >
                  {cta.secondaryLabel}
                </a>
              )}
              {cta.showWhatsApp && (
                <a
                  href={waLink(settings.whatsapp)}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-full border border-background/40 px-6 py-3 text-sm hover:bg-background/10"
                >
                  WhatsApp
                </a>
              )}
            </div>
          </div>
        </section>
      )}
    </>
  );
}

function Hero({ slides }: { slides: HeroSlide[] }) {
  const [index, setIndex] = useState(0);
  const count = slides.length;

  useEffect(() => {
    if (count <= 1) return;
    const t = setInterval(() => setIndex((i) => (i + 1) % count), 6500);
    return () => clearInterval(t);
  }, [count]);

  useEffect(() => {
    if (index > count - 1) setIndex(0);
  }, [count, index]);

  if (count === 0) return null;
  const go = (n: number) => setIndex(((n % count) + count) % count);

  return (
    <section className="relative overflow-hidden bg-secondary/50">
      <div className="relative">
        <div
          className="flex transition-transform duration-700 ease-out"
          style={{ transform: `translateX(-${index * 100}%)` }}
        >
          {slides.map((s) => (
            <div key={s.id} className="w-full shrink-0">
              <div className="container-zeina grid items-center gap-12 py-20 md:grid-cols-2 md:py-28">
                <div className="space-y-7">
                  {s.eyebrow && <span className="eyebrow">{s.eyebrow}</span>}
                  <h1 className="font-serif text-5xl leading-[1.05] text-foreground md:text-6xl lg:text-7xl">
                    {s.title}
                  </h1>
                  {s.subtitle && (
                    <p className="max-w-md text-base leading-relaxed text-muted-foreground">
                      {s.subtitle}
                    </p>
                  )}
                  <div className="flex flex-wrap items-center gap-4 pt-2">
                    {s.ctaLabel && (
                      <a
                        href={s.ctaLink}
                        className="inline-flex items-center gap-2 rounded-full bg-foreground px-7 py-3 text-sm tracking-wide text-background transition hover:bg-foreground/90"
                      >
                        {s.ctaLabel} <ArrowRight size={16} />
                      </a>
                    )}
                    {s.secondaryLabel && (
                      <a
                        href={s.secondaryLink}
                        className="text-sm uppercase tracking-[0.2em] text-foreground/80 underline-offset-8 hover:underline"
                      >
                        {s.secondaryLabel}
                      </a>
                    )}
                  </div>
                  <div className="flex items-center gap-6 pt-6 text-xs text-muted-foreground">
                    <span className="flex items-center gap-2">
                      <Leaf size={14} /> 100% Natural
                    </span>
                    <span className="flex items-center gap-2">
                      <ShieldCheck size={14} /> No Harsh Chemicals
                    </span>
                    <span className="flex items-center gap-2">
                      <Truck size={14} /> Cash on Delivery
                    </span>
                  </div>
                </div>
                <div className="relative">
                  <div className="absolute -left-6 -top-6 hidden h-40 w-40 rounded-full bg-cream/80 md:block" />
                  <img
                    src={s.image}
                    alt={s.title}
                    width={1536}
                    height={1280}
                    className="relative aspect-[5/4] w-full rounded-md object-cover shadow-[0_30px_80px_-40px_rgba(70,55,40,0.35)]"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>

        {count > 1 && (
          <>
            <button
              onClick={() => go(index - 1)}
              aria-label="Previous slide"
              className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full border border-border bg-background/80 p-2 text-foreground backdrop-blur transition hover:bg-background md:left-6"
            >
              <ChevronLeft size={20} />
            </button>
            <button
              onClick={() => go(index + 1)}
              aria-label="Next slide"
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full border border-border bg-background/80 p-2 text-foreground backdrop-blur transition hover:bg-background md:right-6"
            >
              <ChevronRight size={20} />
            </button>
            <div className="absolute bottom-6 left-1/2 flex -translate-x-1/2 gap-2">
              {slides.map((s, i) => (
                <button
                  key={s.id}
                  onClick={() => go(i)}
                  aria-label={`Go to slide ${i + 1}`}
                  className={`h-2 rounded-full transition-all ${
                    i === index
                      ? "w-6 bg-foreground"
                      : "w-2 bg-foreground/30 hover:bg-foreground/50"
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}

function CategorySlider({
  categories,
}: {
  categories: { id: string; label: string; description: string; image: string }[];
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [page, setPage] = useState(0);

  const scrollByCard = (dir: 1 | -1) => {
    const track = trackRef.current;
    if (!track) return;
    const card = track.querySelector<HTMLElement>("[data-card]");
    const amount = card ? card.offsetWidth + 24 : track.clientWidth;
    track.scrollBy({ left: dir * amount, behavior: "smooth" });
  };

  const onScroll = () => {
    const track = trackRef.current;
    if (!track) return;
    const card = track.querySelector<HTMLElement>("[data-card]");
    const w = card ? card.offsetWidth + 24 : 1;
    setPage(Math.round(track.scrollLeft / w));
  };

  return (
    <div className="relative">
      <div
        ref={trackRef}
        onScroll={onScroll}
        className="-mx-1 flex snap-x snap-mandatory gap-6 overflow-x-auto scroll-smooth px-1 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {categories.map((c) => (
          <Link
            key={c.id}
            to="/shop"
            search={{ cat: c.id }}
            data-card
            className="group relative block shrink-0 basis-full snap-start overflow-hidden rounded-md sm:basis-[calc(50%-12px)] lg:basis-[calc(33.333%-16px)]"
          >
            <img
              src={c.image}
              alt={c.label}
              loading="lazy"
              className="aspect-[4/5] w-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-foreground/55 via-foreground/10 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-7 text-background">
              <span className="eyebrow text-background/70">Collection</span>
              <h3 className="mt-2 font-serif text-3xl">{c.label}</h3>
              <p className="mt-1 max-w-[18rem] text-sm text-background/85">{c.description}</p>
              <span className="mt-4 inline-flex items-center gap-2 text-xs uppercase tracking-[0.22em]">
                Shop {c.label} <ArrowRight size={14} />
              </span>
            </div>
          </Link>
        ))}
      </div>

      {categories.length > 1 && (
        <>
          <button
            onClick={() => scrollByCard(-1)}
            aria-label="Previous categories"
            className="absolute -left-3 top-1/2 hidden -translate-y-1/2 rounded-full border border-border bg-background p-2 text-foreground shadow-sm transition hover:bg-secondary md:block"
          >
            <ChevronLeft size={20} />
          </button>
          <button
            onClick={() => scrollByCard(1)}
            aria-label="Next categories"
            className="absolute -right-3 top-1/2 hidden -translate-y-1/2 rounded-full border border-border bg-background p-2 text-foreground shadow-sm transition hover:bg-secondary md:block"
          >
            <ChevronRight size={20} />
          </button>
          <div className="mt-6 flex justify-center gap-2">
            {categories.map((c, i) => (
              <span
                key={c.id}
                className={`h-2 rounded-full transition-all ${
                  i === page ? "w-6 bg-foreground" : "w-2 bg-foreground/25"
                }`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function Section({
  eyebrow,
  title,
  subtitle,
  children,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="container-zeina py-20">
      <div className="mx-auto mb-14 max-w-2xl text-center">
        {eyebrow && <span className="eyebrow">{eyebrow}</span>}
        <h2 className="mt-3 font-serif text-4xl md:text-5xl">{title}</h2>
        {subtitle && <p className="mt-4 text-muted-foreground">{subtitle}</p>}
      </div>
      {children}
    </section>
  );
}
