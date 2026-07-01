import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { getServiceClient, requireAdmin } from "../supabase/server";
import type { SiteSettings } from "../site-settings";

// Durable site-wide settings live in the `site_settings` key/value table and are
// read on every SSR request (never from a stale client cache). This is the fix
// for the "admin loses saved logo / settings after a while" bug: those values
// previously lived ONLY in the browser's localStorage (per-device, non-durable,
// invisible to the server). The source of truth is now the database.
const auth = z.string().min(1, "Auth token required");

const KEY_SHOW_BUNDLES = "show_bundles_section";
const KEY_BUNDLES_TITLE = "bundles_section_title";
const KEY_SITE_CONFIG = "site_config";

const siteConfigSchema = z.object({
  siteName: z.string().default(""),
  tagline: z.string().default(""),
  logoUrl: z.string().default(""),
  phone: z.string().default(""),
  whatsapp: z.string().default(""),
  email: z.string().default(""),
  address: z.string().default(""),
  instagram: z.string().default(""),
  facebook: z.string().default(""),
  tiktok: z.string().default(""),
  youtube: z.string().default(""),
});

export interface PublicSettingsPayload {
  showBundles: boolean;
  bundlesTitle: string;
  /** Persisted site identity/contact config, or null if never saved. */
  siteConfig: SiteSettings | null;
}

async function readKv(): Promise<Map<string, string>> {
  const sb = getServiceClient();
  const { data } = await sb.from("site_settings").select("key,value");
  return new Map((data ?? []).map((r) => [String(r.key), String(r.value ?? "")]));
}

async function writeKv(key: string, value: string) {
  const sb = getServiceClient();
  const { error } = await sb
    .from("site_settings")
    .upsert({ key, value, updated_at: new Date().toISOString() }, { onConflict: "key" });
  if (error) throw new Error(error.message);
}

/** Public read of durable settings (bundle section visibility + title, and the
 *  persisted site config). Used by the root loader (SSR). */
export const getPublicSettings = createServerFn({ method: "GET" }).handler(
  async (): Promise<PublicSettingsPayload> => {
    const kv = await readKv();
    let siteConfig: SiteSettings | null = null;
    const raw = kv.get(KEY_SITE_CONFIG);
    if (raw) {
      try {
        siteConfig = JSON.parse(raw) as SiteSettings;
      } catch {
        siteConfig = null;
      }
    }
    return {
      // Default to visible when the key is absent (matches the seed).
      showBundles: (kv.get(KEY_SHOW_BUNDLES) ?? "true") !== "false",
      bundlesTitle: kv.get(KEY_BUNDLES_TITLE) || "Shop Our Bundles",
      siteConfig,
    };
  },
);

/** Admin: toggle the homepage bundle section + set its title. */
export const saveBundleSettings = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({ token: auth, showBundles: z.boolean(), bundlesTitle: z.string().default("") }),
  )
  .handler(async ({ data }) => {
    await requireAdmin(data.token);
    await writeKv(KEY_SHOW_BUNDLES, data.showBundles ? "true" : "false");
    await writeKv(KEY_BUNDLES_TITLE, data.bundlesTitle);
    return { ok: true };
  });

/** Admin: persist the site identity/contact config (the localStorage→DB fix). */
export const saveSiteConfig = createServerFn({ method: "POST" })
  .inputValidator(z.object({ token: auth, config: siteConfigSchema }))
  .handler(async ({ data }) => {
    await requireAdmin(data.token);
    await writeKv(KEY_SITE_CONFIG, JSON.stringify(data.config));
    return { ok: true };
  });
