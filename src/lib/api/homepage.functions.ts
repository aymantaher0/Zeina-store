import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { getServiceClient, requireAdmin } from "../supabase/server";

const auth = z.string().min(1, "Auth token required");

const heroSchema = z.object({
  id: z.string().min(1),
  image: z.string().default(""),
  eyebrow: z.string().default(""),
  title: z.string().default(""),
  subtitle: z.string().default(""),
  ctaLabel: z.string().default(""),
  ctaLink: z.string().default(""),
  secondaryLabel: z.string().default(""),
  secondaryLink: z.string().default(""),
  sortOrder: z.number().optional(),
});

export const saveHeroSlide = createServerFn({ method: "POST" })
  .inputValidator(z.object({ token: auth, slide: heroSchema }))
  .handler(async ({ data }) => {
    await requireAdmin(data.token);
    const s = data.slide;
    const sb = getServiceClient();
    const { error } = await sb.from("homepage_hero_slides").upsert(
      {
        id: s.id,
        image: s.image,
        eyebrow: s.eyebrow,
        title: s.title,
        subtitle: s.subtitle,
        cta_label: s.ctaLabel,
        cta_link: s.ctaLink,
        secondary_label: s.secondaryLabel,
        secondary_link: s.secondaryLink,
        ...(s.sortOrder != null ? { sort_order: s.sortOrder } : {}),
      },
      { onConflict: "id" },
    );
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deleteHeroSlide = createServerFn({ method: "POST" })
  .inputValidator(z.object({ token: auth, id: z.string().min(1) }))
  .handler(async ({ data }) => {
    await requireAdmin(data.token);
    const sb = getServiceClient();
    const { error } = await sb.from("homepage_hero_slides").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

const whySchema = z.object({
  id: z.string().min(1),
  icon: z.string().default("Leaf"),
  title: z.string().default(""),
  text: z.string().default(""),
  sortOrder: z.number().optional(),
});

export const saveWhyCard = createServerFn({ method: "POST" })
  .inputValidator(z.object({ token: auth, card: whySchema }))
  .handler(async ({ data }) => {
    await requireAdmin(data.token);
    const c = data.card;
    const sb = getServiceClient();
    const { error } = await sb.from("homepage_why_cards").upsert(
      {
        id: c.id,
        icon: c.icon,
        title: c.title,
        text: c.text,
        ...(c.sortOrder != null ? { sort_order: c.sortOrder } : {}),
      },
      { onConflict: "id" },
    );
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deleteWhyCard = createServerFn({ method: "POST" })
  .inputValidator(z.object({ token: auth, id: z.string().min(1) }))
  .handler(async ({ data }) => {
    await requireAdmin(data.token);
    const sb = getServiceClient();
    const { error } = await sb.from("homepage_why_cards").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

const ctaSchema = z.object({
  heading: z.string().default(""),
  text: z.string().default(""),
  primaryLabel: z.string().default(""),
  primaryLink: z.string().default(""),
  secondaryLabel: z.string().default(""),
  secondaryLink: z.string().default(""),
  showWhatsApp: z.boolean().default(true),
});

const sectionsSchema = z.object({
  bestSellers: z.boolean(),
  categories: z.boolean(),
  whyZeina: z.boolean(),
  articles: z.boolean(),
  reviews: z.boolean(),
  cta: z.boolean(),
});

/** Upsert the singleton homepage_settings row (CTA + section toggles). Accepts
 *  partial updates: only the provided block (cta and/or sections) is written. */
export const saveHomepageSettings = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      token: auth,
      cta: ctaSchema.optional(),
      sections: sectionsSchema.optional(),
    }),
  )
  .handler(async ({ data }) => {
    await requireAdmin(data.token);
    const sb = getServiceClient();
    const patch: Record<string, unknown> = { id: 1, updated_at: new Date().toISOString() };
    if (data.cta) {
      patch.cta_heading = data.cta.heading;
      patch.cta_text = data.cta.text;
      patch.cta_primary_label = data.cta.primaryLabel;
      patch.cta_primary_link = data.cta.primaryLink;
      patch.cta_secondary_label = data.cta.secondaryLabel;
      patch.cta_secondary_link = data.cta.secondaryLink;
      patch.cta_show_whatsapp = data.cta.showWhatsApp;
    }
    if (data.sections) patch.sections = data.sections;
    const { error } = await sb.from("homepage_settings").upsert(patch, { onConflict: "id" });
    if (error) throw new Error(error.message);
    return { ok: true };
  });
