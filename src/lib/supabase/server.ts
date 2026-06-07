// Server-only Supabase helpers. The `.server`-style usage rule applies: this
// module must ONLY be imported inside createServerFn `.handler()` bodies so it
// is tree-shaken from the client bundle. It uses the SERVICE-ROLE key, which
// bypasses RLS and must never reach the browser.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// NOTE: we intentionally use the GLOBAL `process` (always available in Node)
// rather than `import process from "node:process"`. Importing the builtin makes
// Node build an ESM facade for it, which eagerly evaluates the `stdin` getter —
// under Phusion Passenger (Hostinger's Node runtime) that throws `open EEXIST`
// and crashes the first request. The global avoids the facade entirely.

// In `vite dev` and `node .output/server/index.mjs`, Vite does NOT push .env
// values into process.env. Load them once here (server-only). On Hostinger the
// panel sets process.env directly, so this no-ops.
let envLoaded = false;
function ensureEnv() {
  if (envLoaded) return;
  envLoaded = true;
  if (process.env.SUPABASE_SERVICE_ROLE_KEY && process.env.VITE_SUPABASE_URL) return;
  try {
    const raw = readFileSync(join(process.cwd(), ".env"), "utf8");
    for (const line of raw.split("\n")) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eq = trimmed.indexOf("=");
      if (eq === -1) continue;
      const key = trimmed.slice(0, eq).trim();
      let val = trimmed.slice(eq + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      if (!(key in process.env)) process.env[key] = val;
    }
  } catch {
    /* no .env on disk — rely on real process.env (e.g. hosting panel) */
  }
}

export function supabaseUrl(): string {
  ensureEnv();
  const url = process.env.VITE_SUPABASE_URL;
  if (!url) throw new Error("Missing VITE_SUPABASE_URL");
  return url.replace(/\/$/, "");
}

/** Service-role client. Bypasses RLS — server-only. New client per call keeps
 *  it stateless and request-safe. */
export function getServiceClient(): SupabaseClient {
  ensureEnv();
  const url = process.env.VITE_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Missing Supabase server env (URL / service-role key)");
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/** Resolve a stored image value to a browser-loadable URL.
 *  - storage paths ("products/img1.png") → public bucket URL
 *  - data: URLs and http(s) URLs → returned unchanged (admin uploads / externals) */
export function publicImageUrl(path: string | null | undefined): string {
  if (!path) return "";
  if (/^(https?:|data:|blob:)/i.test(path)) return path;
  return `${supabaseUrl()}/storage/v1/object/public/media/${path.replace(/^\/+/, "")}`;
}

/** Validate a Supabase access token and require the admin role. Throws on
 *  failure. All write server functions funnel through this. */
export async function requireAdmin(token: string | undefined | null) {
  if (!token) throw new Error("Unauthorized: sign in required");
  const sb = getServiceClient();
  const { data, error } = await sb.auth.getUser(token);
  if (error || !data.user) throw new Error("Unauthorized: invalid session");
  const role = (data.user.app_metadata as { role?: string } | null)?.role;
  if (role !== "admin") throw new Error("Forbidden: admin access required");
  return data.user;
}
