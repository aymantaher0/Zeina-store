# Zeina Beauty Portal — Backend & Deployment Guide

The site is a **TanStack Start (React SSR)** app backed by **Supabase**
(Postgres + Auth + Storage). All data — products, categories, articles, reviews,
homepage content, orders and messages — lives in the database and is managed
from the `/admin` dashboard.

## Architecture

```
Browser ──► TanStack Start server functions ──► Supabase (service-role key)
   │                  (Node SSR)                    Postgres + Storage
   └──► Supabase Auth (anon key) ── sign in to /admin
```

- **Reads** (catalog, homepage) run server-side in the root route loader, so
  pages are server-rendered with live data.
- **Writes** (admin CRUD, orders, messages) go through `createServerFn`
  handlers that use the **service-role key** and validate an admin token.
- **RLS** is enabled on every table with **no policies** (deny-by-default). The
  browser-exposed anon key can read/write nothing directly; the service role
  (server-only) bypasses RLS. This is verified — anon `select` returns 0 rows.
- **Images** are stored in the public `media` storage bucket. Admin uploads are
  saved inline (data URLs); seed assets are stored as bucket paths and resolved
  to public URLs server-side.

### Environment variables

| Variable | Scope | Notes |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | public | Project URL (shipped to browser) |
| `VITE_SUPABASE_ANON_KEY` | public | Anon key — auth + RLS-guarded reads only |
| `SUPABASE_SERVICE_ROLE_KEY` | **secret** | Server-only. **Never** prefix with `VITE_` |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | setup-only | Used by the setup script to create the admin user |

`.env` is gitignored. `.env.example` is the template.

---

## 1. Local development (already configured)

```bash
# Start the local Supabase stack (needs Docker running)
npx supabase start

# Apply schema + seed (re-runnable)
npx supabase db reset

# Upload seed images + create the admin auth user
node --env-file=.env scripts/setup-supabase.mjs

# Run the app
npm run dev
```

Sign in at `/admin/login` with `admin@zeina.local` / `zeina2024`.

---

## 2. Production Supabase (cloud)

1. Create a project at <https://supabase.com/dashboard>.
2. From **Project Settings → API**, copy the **Project URL**, **anon** key and
   **service_role** key.
3. Link the CLI and push the schema:
   ```bash
   npx supabase link --project-ref YOUR-PROJECT-REF
   npx supabase db push          # applies supabase/migrations/*
   ```
4. Load the seed data (one-time). Either paste `supabase/seed.sql` into the
   Dashboard **SQL Editor** and run it, or:
   ```bash
   psql "YOUR-DB-CONNECTION-STRING" -f supabase/seed.sql
   ```
5. Create a production `.env` with the cloud values, then upload images and
   create the admin user against the cloud project:
   ```bash
   # Use a STRONG admin password for production
   ADMIN_EMAIL=you@yourdomain.com ADMIN_PASSWORD='a-strong-password' \
     node --env-file=.env scripts/setup-supabase.mjs
   ```

> Security: change the default `admin@zeina.local` / `zeina2024` for production.
> Add or reset admin accounts in **Supabase → Authentication → Users**; an admin
> account must have `app_metadata.role = "admin"` (the setup script sets this).

---

## 3. Deploy the app to Hostinger (Node.js Web App / SSR)

The build target is the Nitro **node-server** preset (`vite.config.ts`).

1. Build locally or on the server:
   ```bash
   npm ci          # .npmrc sets legacy-peer-deps for the nitro peer range
   npm run build   # outputs .output/server/index.mjs
   ```
2. In the Hostinger panel, create a **Node.js** application:
   - **Application root**: the project folder
   - **Startup file / command**: `npm run start` (runs `node .output/server/index.mjs`)
   - **Node version**: 20+ (24 recommended)
3. Add the environment variables in the panel:
   - `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
   - (`PORT` is provided by Hostinger; the server reads it automatically.)
4. Deploy. The server reads `PORT` from the environment and serves SSR + the
   static assets in `.output/public`.

> The server reads config from `process.env`. Locally it falls back to reading
> `.env` from the working directory; on Hostinger the panel-set variables are
> used directly, so no `.env` file is needed in production.

---

## Verification checklist

- [x] Public pages SSR live catalog/homepage from Supabase
- [x] Product/category/hero images resolve to public storage URLs
- [x] RLS deny-by-default (anon reads return 0 rows)
- [x] Admin sign-in issues a token with `role: admin`
- [x] Orders + messages persist to the database
- [x] Service-role key and server-only code are absent from the client bundle
