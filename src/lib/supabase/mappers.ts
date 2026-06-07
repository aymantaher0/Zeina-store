// Server-only mappers: Supabase rows -> app domain types. Imported only inside
// server-function handlers (pulls in server.ts / node), so it never ships to
// the client.
import { publicImageUrl } from "./server";
import type { Product, ProductSize, CategoryInfo, Review } from "../products";
import type { Article } from "../content";
import type {
  HomepageContent,
  HeroSlide,
  WhyCard,
  CtaContent,
  SectionToggles,
} from "../homepage";

type Row = Record<string, unknown>;

const str = (v: unknown) => (v == null ? "" : String(v));
const arr = (v: unknown): string[] => (Array.isArray(v) ? v.map(String) : []);
const num = (v: unknown) => (typeof v === "number" ? v : Number(v ?? 0));

export function mapProduct(row: Row, sizes: Row[]): Product {
  return {
    slug: str(row.slug),
    name: str(row.name),
    category: str(row.category),
    categoryLabel: str(row.category_label),
    price: num(row.price),
    image: publicImageUrl(str(row.image)),
    short: str(row.short),
    description: str(row.description),
    benefits: arr(row.benefits),
    ingredients: arr(row.ingredients),
    howToUse: str(row.how_to_use),
    suitableFor: str(row.suitable_for),
    sizes: sizes
      .filter((s) => str(s.product_slug) === str(row.slug))
      .map<ProductSize>((s) => ({ label: str(s.label), price: num(s.price) })),
    inStock: Boolean(row.in_stock),
    featured: Boolean(row.featured),
    bestseller: Boolean(row.bestseller),
  };
}

export function mapCategory(row: Row): CategoryInfo {
  return {
    id: str(row.id),
    label: str(row.label),
    description: str(row.description),
    image: publicImageUrl(str(row.image)),
  };
}

export function mapArticle(row: Row): Article {
  return {
    slug: str(row.slug),
    title: str(row.title),
    excerpt: str(row.excerpt),
    image: publicImageUrl(str(row.image)),
    tag: str(row.tag),
    readTime: str(row.read_time),
    content: arr(row.content),
  };
}

export function mapReview(row: Row): Review {
  return {
    id: str(row.id),
    name: str(row.name),
    rating: num(row.rating),
    text: str(row.text),
  };
}

export function mapHeroSlide(row: Row): HeroSlide {
  return {
    id: str(row.id),
    image: publicImageUrl(str(row.image)),
    eyebrow: str(row.eyebrow),
    title: str(row.title),
    subtitle: str(row.subtitle),
    ctaLabel: str(row.cta_label),
    ctaLink: str(row.cta_link),
    secondaryLabel: str(row.secondary_label),
    secondaryLink: str(row.secondary_link),
  };
}

export function mapWhyCard(row: Row): WhyCard {
  return {
    id: str(row.id),
    icon: str(row.icon),
    title: str(row.title),
    text: str(row.text),
  };
}

export function mapCta(row: Row | null): CtaContent {
  return {
    heading: str(row?.cta_heading),
    text: str(row?.cta_text),
    primaryLabel: str(row?.cta_primary_label),
    primaryLink: str(row?.cta_primary_link),
    secondaryLabel: str(row?.cta_secondary_label),
    secondaryLink: str(row?.cta_secondary_link),
    showWhatsApp: Boolean(row?.cta_show_whatsapp),
  };
}

export function mapSections(row: Row | null): SectionToggles {
  const s = (row?.sections ?? {}) as Partial<SectionToggles>;
  return {
    bestSellers: s.bestSellers ?? true,
    categories: s.categories ?? true,
    whyZeina: s.whyZeina ?? true,
    articles: s.articles ?? true,
    reviews: s.reviews ?? true,
    cta: s.cta ?? true,
  };
}

export function buildHomepage(
  hero: Row[],
  why: Row[],
  settings: Row | null,
): HomepageContent {
  return {
    heroSlides: hero.map(mapHeroSlide),
    whyCards: why.map(mapWhyCard),
    cta: mapCta(settings),
    sections: mapSections(settings),
  };
}
