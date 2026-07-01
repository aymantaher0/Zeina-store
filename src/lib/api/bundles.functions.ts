import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { getServiceClient, requireAdmin } from "../supabase/server";
import { mapBundle } from "../supabase/mappers";
import { BUNDLE_STATUSES, type Bundle } from "../bundles.types";

// All Supabase queries here use the client's parameterised builder (.eq/.upsert/
// .insert), never string-concatenated SQL — so they are not susceptible to SQL
// injection. Mutations require a valid admin token via requireAdmin().
const auth = z.string().min(1, "Auth token required");

// Admin image uploads arrive as data: URLs. Guard type + size server-side
// (defence in depth — the editor validates too). Max 5MB, jpg/png/webp only.
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
function assertValidImage(image: string) {
  if (!image || !image.startsWith("data:")) return; // empty or already-hosted URL
  const m = /^data:(image\/(jpeg|jpg|png|webp));base64,(.*)$/i.exec(image);
  if (!m) throw new Error("Image must be a JPG, PNG or WEBP file");
  // base64 length * 3/4 ≈ decoded byte size.
  const bytes = Math.floor((m[3].length * 3) / 4);
  if (bytes > MAX_IMAGE_BYTES) throw new Error("Image must be 5MB or smaller");
}

const bundleSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string().default(""),
  image: z.string().default(""),
  originalPrice: z.number().default(0),
  bundlePrice: z.number().default(0),
  status: z.enum(BUNDLE_STATUSES),
  displayOrder: z.number().int().default(0),
  productSlugs: z.array(z.string().min(1)).default([]),
});

/** Read every bundle row + its product links, then map. Shared by the public
 *  (active-only) and admin (all) readers. */
async function loadBundles(activeOnly: boolean): Promise<Bundle[]> {
  const sb = getServiceClient();
  let q = sb
    .from("bundles")
    .select("*")
    .order("display_order", { ascending: true })
    .order("created_at", { ascending: false });
  if (activeOnly) q = q.eq("status", "active");

  const [bundles, links, products] = await Promise.all([
    q,
    sb.from("bundle_products").select("*"),
    sb.from("products").select("slug,name,image,price"),
  ]);
  const linkRows = links.data ?? [];
  const productRows = products.data ?? [];
  return (bundles.data ?? []).map((b) => mapBundle(b, linkRows, productRows));
}

/** Public: active bundles only (homepage section + /bundles page). SSR loader. */
export const getActiveBundles = createServerFn({ method: "GET" }).handler(
  async (): Promise<Bundle[]> => loadBundles(true),
);

/** Admin: every bundle, including drafts. */
export const listAllBundles = createServerFn({ method: "POST" })
  .inputValidator(z.object({ token: auth }))
  .handler(async ({ data }): Promise<Bundle[]> => {
    await requireAdmin(data.token);
    return loadBundles(false);
  });

/** Admin: create or update a bundle and replace its product set wholesale. */
export const saveBundle = createServerFn({ method: "POST" })
  .inputValidator(z.object({ token: auth, bundle: bundleSchema }))
  .handler(async ({ data }) => {
    await requireAdmin(data.token);
    const b = data.bundle;
    assertValidImage(b.image);
    const sb = getServiceClient();
    const { error } = await sb.from("bundles").upsert(
      {
        id: b.id,
        name: b.name,
        description: b.description,
        image: b.image,
        original_price: b.originalPrice,
        bundle_price: b.bundlePrice,
        status: b.status,
        display_order: b.displayOrder,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id" },
    );
    if (error) throw new Error(error.message);

    // Replace the product set (simplest correct strategy — mirrors saveProduct).
    await sb.from("bundle_products").delete().eq("bundle_id", b.id);
    if (b.productSlugs.length) {
      const { error: lErr } = await sb.from("bundle_products").insert(
        b.productSlugs.map((slug, i) => ({
          bundle_id: b.id,
          product_slug: slug,
          sort_order: i,
        })),
      );
      if (lErr) throw new Error(lErr.message);
    }
    return { ok: true };
  });

/** Admin: delete a bundle (its product links cascade). */
export const deleteBundle = createServerFn({ method: "POST" })
  .inputValidator(z.object({ token: auth, id: z.string().min(1) }))
  .handler(async ({ data }) => {
    await requireAdmin(data.token);
    const sb = getServiceClient();
    const { error } = await sb.from("bundles").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/** Admin: persist a new display order for one or more bundles. */
export const setBundleOrder = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      token: auth,
      order: z.array(z.object({ id: z.string().min(1), displayOrder: z.number().int() })),
    }),
  )
  .handler(async ({ data }) => {
    await requireAdmin(data.token);
    const sb = getServiceClient();
    for (const o of data.order) {
      const { error } = await sb
        .from("bundles")
        .update({ display_order: o.displayOrder })
        .eq("id", o.id);
      if (error) throw new Error(error.message);
    }
    return { ok: true };
  });
