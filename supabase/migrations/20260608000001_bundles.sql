-- ============================================================================
-- Bundles feature (ADDITIVE) — product bundles + a generic key/value settings
-- table. Nothing in the original schema is altered; these are new tables only.
--
-- Adaptation note: the feature spec referenced `bundle_products.product_id INT
-- REFERENCES products(id)`, but this project's `products` table uses
-- `slug TEXT` as its primary key (there is NO integer id). So the join column
-- here is `product_slug TEXT REFERENCES products(slug)`.
--
-- Persistence note: admin-uploaded images are stored INLINE as data: URLs in
-- text columns (same pattern as products/hero slides), never on the local
-- filesystem. That makes them durable in the database and immune to the
-- "uploads vanish after a while" bug that local-disk storage causes on
-- ephemeral / multi-instance hosting. The `site_settings` table likewise moves
-- previously browser-only (localStorage) admin settings into durable storage.
--
-- Like every other table, RLS is enabled with NO policies: the anon/auth keys
-- can touch nothing; only the server-side service-role key (used inside server
-- functions) can read/write.
-- ============================================================================

create table if not exists public.bundles (
  id             uuid primary key default gen_random_uuid(),
  name           text not null default '',
  description    text not null default '',
  image          text not null default '',
  original_price numeric not null default 0,
  bundle_price   numeric not null default 0,
  status         text not null default 'draft' check (status in ('active','draft')),
  display_order  int not null default 0,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index if not exists bundles_status_order_idx on public.bundles (status, display_order);

create table if not exists public.bundle_products (
  id           uuid primary key default gen_random_uuid(),
  bundle_id    uuid not null references public.bundles (id) on delete cascade,
  product_slug text not null references public.products (slug) on update cascade on delete cascade,
  sort_order   int  not null default 0
);
create index if not exists bundle_products_bundle_idx on public.bundle_products (bundle_id);
create index if not exists bundle_products_product_idx on public.bundle_products (product_slug);

-- Generic key/value store for durable site-wide settings (bundle section
-- visibility + title, and the site identity/contact config that previously
-- lived only in the browser's localStorage).
create table if not exists public.site_settings (
  key        text primary key,
  value      text not null default '',
  updated_at timestamptz not null default now()
);

insert into public.site_settings (key, value) values
  ('show_bundles_section', 'true'),
  ('bundles_section_title', 'Shop Our Bundles')
on conflict (key) do nothing;

alter table public.bundles         enable row level security;
alter table public.bundle_products enable row level security;
alter table public.site_settings   enable row level security;
