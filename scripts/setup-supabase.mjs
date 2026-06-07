// One-time setup for a Supabase project (local OR cloud):
//   1. Uploads the bundled seed images into the public `media` storage bucket.
//   2. Creates the admin auth user used to sign into /admin.
//
// Reads credentials from the environment (load a .env with `node --env-file`):
//   VITE_SUPABASE_URL            project URL
//   SUPABASE_SERVICE_ROLE_KEY    service-role secret (server-only)
//   ADMIN_EMAIL / ADMIN_PASSWORD optional, defaults below
//
// Usage:
//   node --env-file=.env scripts/setup-supabase.mjs
//
// Safe to re-run: uploads use upsert and the admin user is created only if missing.

import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { createClient } from "@supabase/supabase-js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..");
const ASSETS = join(ROOT, "src", "assets");

const URL = process.env.VITE_SUPABASE_URL;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || "admin@zeina.local";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "zeina2024";

if (!URL || !SERVICE_KEY) {
  console.error("Missing VITE_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in env.");
  process.exit(1);
}

const supabase = createClient(URL, SERVICE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

// storage path -> source file on disk
const UPLOADS = [
  ...[1, 2, 3, 4, 5, 7, 8, 9, 10, 11, 12, 13, 14, 15, 17, 19].map((n) => [
    `products/img${n}.png`,
    join(ASSETS, "products-real", `img${n}.png`),
    "image/png",
  ]),
  ["categories/cat-skin.jpg", join(ASSETS, "cat-skin.jpg"), "image/jpeg"],
  ["categories/cat-hair.jpg", join(ASSETS, "cat-hair.jpg"), "image/jpeg"],
  ["categories/cat-body.jpg", join(ASSETS, "cat-body.jpg"), "image/jpeg"],
  ["articles/article-1.jpg", join(ASSETS, "article-1.jpg"), "image/jpeg"],
  ["articles/article-2.jpg", join(ASSETS, "article-2.jpg"), "image/jpeg"],
  ["articles/article-3.jpg", join(ASSETS, "article-3.jpg"), "image/jpeg"],
  ["hero/hero.jpg", join(ASSETS, "hero.jpg"), "image/jpeg"],
];

async function ensureBucket() {
  const { data } = await supabase.storage.getBucket("media");
  if (!data) {
    const { error } = await supabase.storage.createBucket("media", { public: true });
    if (error && !/already exists/i.test(error.message)) throw error;
    console.log("• created public bucket `media`");
  }
}

async function uploadAll() {
  let ok = 0;
  for (const [path, file, contentType] of UPLOADS) {
    const body = await readFile(file);
    const { error } = await supabase.storage
      .from("media")
      .upload(path, body, { contentType, upsert: true });
    if (error) {
      console.error(`  ✗ ${path}: ${error.message}`);
    } else {
      ok++;
    }
  }
  console.log(`• uploaded ${ok}/${UPLOADS.length} images to media bucket`);
}

async function ensureAdmin() {
  // Look for an existing user with the admin email.
  const { data: list } = await supabase.auth.admin.listUsers();
  const existing = list?.users?.find((u) => u.email === ADMIN_EMAIL);
  if (existing) {
    console.log(`• admin user already exists: ${ADMIN_EMAIL}`);
    return;
  }
  const { error } = await supabase.auth.admin.createUser({
    email: ADMIN_EMAIL,
    password: ADMIN_PASSWORD,
    email_confirm: true,
    app_metadata: { role: "admin" },
  });
  if (error) throw error;
  console.log(`• created admin user: ${ADMIN_EMAIL} (password: ${ADMIN_PASSWORD})`);
}

await ensureBucket();
await uploadAll();
await ensureAdmin();
console.log("✓ Supabase setup complete.");
