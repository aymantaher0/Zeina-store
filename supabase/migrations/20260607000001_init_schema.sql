-- ============================================================================
-- Zeina Beauty Portal — initial schema
-- Catalog (products, categories, articles, reviews), editable homepage content,
-- transactional data (orders, messages). All access is funnelled through
-- TanStack Start server functions using the Supabase service-role key, so RLS
-- is enabled on every table with NO public policies (deny-by-default). The
-- service role bypasses RLS; the browser-exposed anon key can touch nothing.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Catalog
-- ----------------------------------------------------------------------------
create table if not exists public.categories (
  id          text primary key,
  label       text not null,
  description text not null default '',
  image       text not null default '',
  sort_order  int  not null default 0,
  created_at  timestamptz not null default now()
);

create table if not exists public.products (
  slug           text primary key,
  name           text not null,
  category       text references public.categories (id) on update cascade on delete set null,
  category_label text not null default '',
  price          numeric not null default 0,
  image          text not null default '',
  short          text not null default '',
  description    text not null default '',
  benefits       text[] not null default '{}',
  ingredients    text[] not null default '{}',
  how_to_use     text not null default '',
  suitable_for   text not null default '',
  in_stock       boolean not null default true,
  featured       boolean not null default false,
  bestseller     boolean not null default false,
  sort_order     int not null default 0,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index if not exists products_category_idx on public.products (category);

create table if not exists public.product_sizes (
  id           uuid primary key default gen_random_uuid(),
  product_slug text not null references public.products (slug) on update cascade on delete cascade,
  label        text not null,
  price        numeric not null default 0,
  sort_order   int not null default 0
);
create index if not exists product_sizes_product_idx on public.product_sizes (product_slug);

create table if not exists public.articles (
  slug       text primary key,
  title      text not null,
  excerpt    text not null default '',
  image      text not null default '',
  tag        text not null default '',
  read_time  text,
  content    text[] not null default '{}',
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.reviews (
  id         text primary key,
  name       text not null,
  rating     int not null default 5 check (rating between 1 and 5),
  text       text not null default '',
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- Editable homepage content
-- ----------------------------------------------------------------------------
create table if not exists public.homepage_hero_slides (
  id              text primary key default gen_random_uuid()::text,
  image           text not null default '',
  eyebrow         text not null default '',
  title           text not null default '',
  subtitle        text not null default '',
  cta_label       text not null default '',
  cta_link        text not null default '',
  secondary_label text not null default '',
  secondary_link  text not null default '',
  sort_order      int not null default 0
);

create table if not exists public.homepage_why_cards (
  id         text primary key default gen_random_uuid()::text,
  icon       text not null default 'Leaf',
  title      text not null default '',
  text       text not null default '',
  sort_order int not null default 0
);

-- Singleton row holding CTA strip content + section visibility toggles.
create table if not exists public.homepage_settings (
  id                  int primary key default 1 check (id = 1),
  cta_heading         text not null default '',
  cta_text            text not null default '',
  cta_primary_label   text not null default '',
  cta_primary_link    text not null default '',
  cta_secondary_label text not null default '',
  cta_secondary_link  text not null default '',
  cta_show_whatsapp   boolean not null default true,
  sections            jsonb not null default '{}'::jsonb,
  updated_at          timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- Transactional data
-- ----------------------------------------------------------------------------
create sequence if not exists public.order_no_seq start 1001;

create table if not exists public.orders (
  id             uuid primary key default gen_random_uuid(),
  order_no       bigint not null default nextval('public.order_no_seq'),
  code           text generated always as ('ZN-' || lpad(order_no::text, 4, '0')) stored,
  customer_name  text not null,
  customer_phone text not null,
  customer_email text,
  city           text not null default '',
  area           text not null default '',
  address        text not null default '',
  landmark       text,
  notes          text,
  subtotal       numeric not null default 0,
  delivery       numeric not null default 0,
  total          numeric not null default 0,
  payment        text not null default 'cod',
  status         text not null default 'New'
                 check (status in ('New','Confirmed','Processing','Shipped','Delivered','Cancelled')),
  created_at     timestamptz not null default now()
);
create unique index if not exists orders_code_idx on public.orders (code);

create table if not exists public.order_items (
  id       uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  slug     text not null,
  name     text not null,
  image    text not null default '',
  price    numeric not null default 0,
  qty      int not null default 1,
  size     text
);
create index if not exists order_items_order_idx on public.order_items (order_id);

create table if not exists public.messages (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  phone      text not null,
  email      text,
  message    text not null,
  read       boolean not null default false,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- Row Level Security: enable everywhere, add NO policies.
-- Deny-by-default for anon/authenticated roles; the server-side service-role
-- key (used only inside server functions) bypasses RLS entirely.
-- ----------------------------------------------------------------------------
alter table public.categories            enable row level security;
alter table public.products              enable row level security;
alter table public.product_sizes         enable row level security;
alter table public.articles              enable row level security;
alter table public.reviews               enable row level security;
alter table public.homepage_hero_slides  enable row level security;
alter table public.homepage_why_cards    enable row level security;
alter table public.homepage_settings     enable row level security;
alter table public.orders                enable row level security;
alter table public.order_items           enable row level security;
alter table public.messages              enable row level security;

-- ----------------------------------------------------------------------------
-- Storage bucket for product / category / article / hero images (public read).
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('media', 'media', true)
on conflict (id) do nothing;
