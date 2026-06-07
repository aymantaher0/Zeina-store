import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { getServiceClient, requireAdmin } from "../supabase/server";

// All mutations require a valid admin Supabase access token. The token is read
// from the browser auth session and passed in by the caller.
const auth = z.string().min(1, "Auth token required");

const sizeSchema = z.object({ label: z.string(), price: z.number() });

const productSchema = z.object({
  slug: z.string().min(1),
  name: z.string().min(1),
  category: z.string().default(""),
  categoryLabel: z.string().default(""),
  price: z.number().default(0),
  image: z.string().default(""),
  short: z.string().default(""),
  description: z.string().default(""),
  benefits: z.array(z.string()).default([]),
  ingredients: z.array(z.string()).default([]),
  howToUse: z.string().default(""),
  suitableFor: z.string().default(""),
  sizes: z.array(sizeSchema).default([]),
  inStock: z.boolean().default(true),
  featured: z.boolean().optional(),
  bestseller: z.boolean().optional(),
});

export const saveProduct = createServerFn({ method: "POST" })
  .inputValidator(z.object({ token: auth, product: productSchema }))
  .handler(async ({ data }) => {
    await requireAdmin(data.token);
    const p = data.product;
    const sb = getServiceClient();
    const { error } = await sb.from("products").upsert(
      {
        slug: p.slug,
        name: p.name,
        category: p.category || null,
        category_label: p.categoryLabel,
        price: p.price,
        image: p.image,
        short: p.short,
        description: p.description,
        benefits: p.benefits,
        ingredients: p.ingredients,
        how_to_use: p.howToUse,
        suitable_for: p.suitableFor,
        in_stock: p.inStock,
        featured: p.featured ?? false,
        bestseller: p.bestseller ?? false,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "slug" },
    );
    if (error) throw new Error(error.message);
    // Replace the size set wholesale (simplest correct strategy).
    await sb.from("product_sizes").delete().eq("product_slug", p.slug);
    if (p.sizes.length) {
      const { error: sErr } = await sb.from("product_sizes").insert(
        p.sizes.map((s, i) => ({
          product_slug: p.slug,
          label: s.label,
          price: s.price,
          sort_order: i,
        })),
      );
      if (sErr) throw new Error(sErr.message);
    }
    return { ok: true };
  });

export const deleteProduct = createServerFn({ method: "POST" })
  .inputValidator(z.object({ token: auth, slug: z.string().min(1) }))
  .handler(async ({ data }) => {
    await requireAdmin(data.token);
    const sb = getServiceClient();
    const { error } = await sb.from("products").delete().eq("slug", data.slug);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

const articleSchema = z.object({
  slug: z.string().min(1),
  title: z.string().min(1),
  excerpt: z.string().default(""),
  image: z.string().default(""),
  tag: z.string().default(""),
  readTime: z.string().optional(),
  content: z.array(z.string()).default([]),
});

export const saveArticle = createServerFn({ method: "POST" })
  .inputValidator(z.object({ token: auth, article: articleSchema }))
  .handler(async ({ data }) => {
    await requireAdmin(data.token);
    const a = data.article;
    const sb = getServiceClient();
    const { error } = await sb.from("articles").upsert(
      {
        slug: a.slug,
        title: a.title,
        excerpt: a.excerpt,
        image: a.image,
        tag: a.tag,
        read_time: a.readTime ?? null,
        content: a.content,
      },
      { onConflict: "slug" },
    );
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deleteArticle = createServerFn({ method: "POST" })
  .inputValidator(z.object({ token: auth, slug: z.string().min(1) }))
  .handler(async ({ data }) => {
    await requireAdmin(data.token);
    const sb = getServiceClient();
    const { error } = await sb.from("articles").delete().eq("slug", data.slug);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

const categorySchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  description: z.string().default(""),
  image: z.string().default(""),
});

export const saveCategory = createServerFn({ method: "POST" })
  .inputValidator(z.object({ token: auth, category: categorySchema }))
  .handler(async ({ data }) => {
    await requireAdmin(data.token);
    const c = data.category;
    const sb = getServiceClient();
    const { error } = await sb
      .from("categories")
      .upsert(
        { id: c.id, label: c.label, description: c.description, image: c.image },
        { onConflict: "id" },
      );
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deleteCategory = createServerFn({ method: "POST" })
  .inputValidator(z.object({ token: auth, id: z.string().min(1) }))
  .handler(async ({ data }) => {
    await requireAdmin(data.token);
    const sb = getServiceClient();
    const { error } = await sb.from("categories").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

const reviewSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  rating: z.number().min(1).max(5),
  text: z.string().default(""),
});

export const saveReview = createServerFn({ method: "POST" })
  .inputValidator(z.object({ token: auth, review: reviewSchema }))
  .handler(async ({ data }) => {
    await requireAdmin(data.token);
    const r = data.review;
    const sb = getServiceClient();
    const { error } = await sb
      .from("reviews")
      .upsert({ id: r.id, name: r.name, rating: r.rating, text: r.text }, { onConflict: "id" });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deleteReview = createServerFn({ method: "POST" })
  .inputValidator(z.object({ token: auth, id: z.string().min(1) }))
  .handler(async ({ data }) => {
    await requireAdmin(data.token);
    const sb = getServiceClient();
    const { error } = await sb.from("reviews").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
