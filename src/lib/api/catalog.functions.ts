import { createServerFn } from "@tanstack/react-start";

import { getServiceClient } from "../supabase/server";
import {
  mapProduct,
  mapCategory,
  mapArticle,
  mapReview,
  buildHomepage,
} from "../supabase/mappers";
import type { Product, CategoryInfo, Review } from "../products";
import type { Article } from "../content";
import type { HomepageContent } from "../homepage";

export interface CatalogData {
  products: Product[];
  categories: CategoryInfo[];
  articles: Article[];
  reviews: Review[];
}

/** Public read of the whole catalog. Runs server-side with the service role and
 *  resolves image paths to public storage URLs. Used by the root loader (SSR)
 *  and to seed the content provider. */
export const getCatalog = createServerFn({ method: "GET" }).handler(
  async (): Promise<CatalogData> => {
    const sb = getServiceClient();
    const [products, sizes, categories, articles, reviews] = await Promise.all([
      sb.from("products").select("*").order("sort_order", { ascending: true }),
      sb.from("product_sizes").select("*").order("sort_order", { ascending: true }),
      sb.from("categories").select("*").order("sort_order", { ascending: true }),
      sb.from("articles").select("*").order("sort_order", { ascending: true }),
      sb.from("reviews").select("*").order("sort_order", { ascending: true }),
    ]);
    const sizeRows = sizes.data ?? [];
    return {
      products: (products.data ?? []).map((p) => mapProduct(p, sizeRows)),
      categories: (categories.data ?? []).map(mapCategory),
      articles: (articles.data ?? []).map(mapArticle),
      reviews: (reviews.data ?? []).map(mapReview),
    };
  },
);

/** Public read of editable homepage content (hero slides, why cards, CTA,
 *  section toggles). */
export const getHomepage = createServerFn({ method: "GET" }).handler(
  async (): Promise<HomepageContent> => {
    const sb = getServiceClient();
    const [hero, why, settings] = await Promise.all([
      sb.from("homepage_hero_slides").select("*").order("sort_order", { ascending: true }),
      sb.from("homepage_why_cards").select("*").order("sort_order", { ascending: true }),
      sb.from("homepage_settings").select("*").eq("id", 1).maybeSingle(),
    ]);
    return buildHomepage(hero.data ?? [], why.data ?? [], settings.data ?? null);
  },
);
