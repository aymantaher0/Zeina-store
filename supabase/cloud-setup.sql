-- ========================================================================
-- Zeina — cloud setup: schema + seed in one paste. Run once in the
-- Supabase SQL Editor (re-runnable: seed truncates then re-inserts).
-- ========================================================================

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


-- ============================================================================
-- Seed data — mirrors the original in-app seed (src/lib/products.ts +
-- src/lib/homepage.tsx). Image columns hold storage object paths inside the
-- `media` bucket; the actual files are uploaded by scripts/upload-assets.mjs.
-- Runs automatically on `supabase db reset`.
-- ============================================================================

-- Idempotent: clear existing rows so re-seeding is clean.
truncate table public.order_items, public.orders,
               public.product_sizes, public.products,
               public.articles, public.reviews,
               public.homepage_hero_slides, public.homepage_why_cards,
               public.homepage_settings, public.messages,
               public.categories
  restart identity cascade;

-- ---------------------------------------------------------------- categories
insert into public.categories (id, label, description, image, sort_order) values
  ('skin', 'Skin Care', 'Daily rituals for a calm, radiant complexion.', 'categories/cat-skin.jpg', 1),
  ('hair', 'Hair Care', 'Botanical care for healthy, lustrous hair.',     'categories/cat-hair.jpg', 2),
  ('body', 'Body Care', 'Soft, nourished skin from head to toe.',         'categories/cat-body.jpg', 3);

-- ------------------------------------------------------------------ products
insert into public.products
  (slug, name, category, category_label, price, image, short, description,
   benefits, ingredients, how_to_use, suitable_for, in_stock, featured, bestseller, sort_order)
values
  ('collagen-face-cleanser', 'Collagen Face Cleanser', 'skin', 'Skin Care', 130, 'products/img1.png',
   'Gentle daily cleanser with collagen for fresh, soft, clean skin.',
   'Zeina Collagen Face Cleanser is a soft daily cleanser suitable for all skin types. It helps remove daily impurities, excess oil and residue without leaving the skin feeling dry or tight.',
   array['Gently cleanses the skin','Suitable for daily use','Helps remove impurities and excess oil','Leaves skin feeling fresh and soft'],
   array['Collagen','Aloe Vera Extract','Glycerin','Coconut-Derived Cleansers','Chamomile Extract','Vitamin E'],
   'Apply a small amount onto damp skin. Massage gently in circular motions, then rinse well with water. Use morning and evening.',
   'All skin types', true, true, true, 1),

  ('tea-tree-face-cleanser', 'Tea Tree Face Cleanser', 'skin', 'Skin Care', 130, 'products/img5.png',
   'Purifying cleanser with tea tree for acne-prone, oily skin.',
   'Zeina Tea Tree Face Cleanser is a gentle purifying cleanser designed for acne-prone and oily skin. It helps remove excess oil and impurities while keeping the skin soft and balanced.',
   array['Helps control excess oil','Purifies acne-prone skin','Gently cleanses without over-drying','Leaves skin clean and refreshed'],
   array['Tea Tree Oil','Aloe Vera Extract','Glycerin','Salicylic Acid','Niacinamide','Coconut-Derived Cleansers'],
   'Apply a small amount onto damp skin. Massage gently in circular motions, then rinse well with water. Use morning and evening.',
   'Oily and acne-prone skin', true, false, false, 2),

  ('centella-moisturizing-cream', 'Centella Moisturizing Cream', 'skin', 'Skin Care', 160, 'products/img2.png',
   'Soothing centella cream that calms and deeply hydrates the skin.',
   'Zeina Centella Moisturizing Cream is a lightweight daily moisturizer powered by centella asiatica. It calms redness, supports the skin barrier and keeps skin hydrated and comfortable all day.',
   array['Calms redness and irritation','Deeply hydrates the skin','Supports the skin barrier','Lightweight, non-greasy finish'],
   array['Centella Asiatica','Hyaluronic Acid','Glycerin','Shea Butter','Panthenol','Vitamin E'],
   'Apply a small amount to clean skin morning and evening. Massage gently until fully absorbed.',
   'All skin types, especially sensitive skin', true, false, false, 3),

  ('niacinamide-serum', 'Niacinamide Serum', 'skin', 'Skin Care', 180, 'products/img4.png',
   'Balancing serum that refines pores and evens skin tone.',
   'Zeina Niacinamide Serum helps control excess oil, minimize the look of pores and even out skin tone for a smoother, clearer complexion.',
   array['Minimizes the look of pores','Controls excess oil','Evens skin tone','Improves skin texture'],
   array['Niacinamide','Zinc PCA','Hyaluronic Acid','Aloe Vera Extract','Glycerin'],
   'Apply a few drops to clean skin morning and evening before moisturizer. Avoid the eye area.',
   'Oily and combination skin', true, false, true, 4),

  ('hyaluronic-collagen-serum', 'Hyaluronic Acid + Collagen Serum', 'skin', 'Skin Care', 260, 'products/img19.png',
   'Plumping serum that hydrates and refreshes tired skin.',
   'Zeina Hyaluronic Acid + Collagen Serum delivers intense hydration to plump and refresh the skin, leaving it soft, supple and visibly revitalized.',
   array['Intensely hydrates the skin','Plumps and smooths fine lines','Boosts skin elasticity','Leaves skin soft and supple'],
   array['Hyaluronic Acid','Collagen','Glycerin','Panthenol','Vitamin E'],
   'Apply a few drops to clean, slightly damp skin morning and evening. Follow with moisturizer.',
   'All skin types, especially dry skin', true, true, false, 5),

  ('sunscreen-spf50', 'Sunscreen SPF50+', 'skin', 'Skin Care', 180, 'products/img15.png',
   'Lightweight broad-spectrum SPF50+ daily sun protection.',
   'Zeina Sunscreen SPF50+ offers broad-spectrum protection against UVA and UVB rays in a lightweight, non-greasy formula that sits well under makeup.',
   array['Broad-spectrum SPF50+ protection','Lightweight, non-greasy finish','Sits well under makeup','Helps prevent dark spots'],
   array['Zinc Oxide','Caprylic/Capric Triglyceride','Niacinamide','Aloe Vera Extract','Glycerin','Vitamin E'],
   'Apply generously as the last step of your morning routine. Reapply every 2 hours when exposed to the sun.',
   'All skin types', true, true, false, 6),

  ('collagen-scrub', 'Collagen Face Scrub', 'skin', 'Skin Care', 90, 'products/img12.png',
   'Gentle exfoliating scrub for smooth, renewed skin.',
   'Zeina Collagen Face Scrub gently buffs away dead skin cells to reveal a smoother, brighter complexion while collagen keeps the skin soft.',
   array['Gently exfoliates dead skin cells','Reveals smoother, brighter skin','Unclogs pores','Leaves skin soft and renewed'],
   array['Collagen','Sugar Granules','Aloe Vera Extract','Glycerin','Vitamin E'],
   'Apply to damp skin and massage gently in circular motions. Rinse well. Use 1-2 times per week.',
   'All skin types', true, false, false, 7),

  ('sulphate-free-shampoo', 'Sulphate-Free Shampoo', 'hair', 'Hair Care', 150, 'products/img17.png',
   'Gentle sulphate-free shampoo with panthenol and aloe vera.',
   'Zeina Sulphate-Free Shampoo cleanses the hair and scalp gently without harsh sulphates. Enriched with panthenol and aloe vera, it leaves hair soft, hydrated and full of life.',
   array['Sulphate-free gentle cleansing','Hydrates hair and scalp','Reduces frizz','Safe for color-treated hair'],
   array['Panthenol','Aloe Vera Gel','Glycerin','Coconut-Derived Cleansers','Vitamin E'],
   'Apply to wet hair, massage gently into the scalp, then rinse thoroughly. Repeat if needed.',
   'All hair types, including color-treated hair', true, true, true, 8),

  ('argan-conditioner', 'Argan Hair Conditioner', 'hair', 'Hair Care', 130, 'products/img9.png',
   'Nourishing argan conditioner for soft, manageable hair.',
   'Zeina Argan Hair Conditioner deeply nourishes and detangles the hair, leaving it soft, smooth and easy to manage with the richness of argan oil.',
   array['Deeply nourishes the hair','Detangles and smooths','Reduces frizz','Adds softness and shine'],
   array['Argan Oil','Panthenol','Glycerin','Shea Butter','Aloe Vera Extract'],
   'After shampooing, apply to mid-lengths and ends. Leave for 2-3 minutes, then rinse well.',
   'All hair types, especially dry hair', true, false, false, 9),

  ('glow-hair-serum', 'Glow Hair Serum', 'hair', 'Hair Care', 150, 'products/img3.png',
   'Lightweight serum for shiny, frizz-free, glowing hair.',
   'Zeina Glow Hair Serum tames frizz and adds instant shine without weighing the hair down. Perfect to finish a blow dry or smooth flyaways on the go.',
   array['Adds instant shine','Tames frizz and flyaways','Lightweight, non-greasy','Protects against heat styling'],
   array['Argan Oil','Jojoba Oil','Vitamin E','Silk Amino Acids'],
   'Apply a few drops to damp or dry hair, focusing on mid-lengths and ends. Do not rinse.',
   'All hair types', true, false, true, 10),

  ('anti-hair-loss-serum', 'Anti-Hair Loss Serum', 'hair', 'Hair Care', 210, 'products/img13.png',
   'Scalp serum that strengthens roots and supports growth.',
   'Zeina Anti-Hair Loss Serum is a targeted scalp treatment that helps strengthen hair roots, reduce shedding and support healthy hair growth.',
   array['Helps reduce hair shedding','Strengthens hair roots','Supports healthy growth','Nourishes the scalp'],
   array['Biotin','Caffeine','Panthenol','Rosemary Extract','Niacinamide'],
   'Apply to a clean, dry or damp scalp. Massage gently with fingertips. Use daily. Do not rinse.',
   'Thinning and weak hair', true, false, false, 11),

  ('roll-on-deodorant', 'Natural Roll-On Deodorant', 'body', 'Body Care', 100, 'products/img10.png',
   'Gentle, long-lasting roll-on deodorant for sensitive skin.',
   'Zeina Natural Roll-On Deodorant offers long-lasting freshness while being gentle on sensitive underarm skin, without harsh aluminium salts.',
   array['Long-lasting freshness','Gentle on sensitive skin','Non-sticky, fast-drying','Aluminium-salt free'],
   array['Zinc Oxide','Caprylic/Capric Triglyceride','Aqua','Coconut Oil','Aloe Vera Extract','Glycerin'],
   'Use on clean, dry skin. Apply a thin, even layer to underarms. Reapply only after cleansing if needed.',
   'All skin types', true, false, true, 12),

  ('eyelashes-eyebrows-serum', 'Eyelashes & Eyebrows Serum', 'body', 'Body Care', 130, 'categories/cat-skin.jpg',
   'Conditioning serum for fuller-looking lashes and brows.',
   'Zeina Eyelashes & Eyebrows Serum conditions and nourishes lashes and brows, helping them appear fuller, healthier and more defined over time.',
   array['Conditions lashes and brows','Helps lashes appear fuller','Nourishes hair follicles','Precise applicator brush'],
   array['Biotin','Castor Oil','Panthenol','Vitamin E','Peptides'],
   'Apply once daily to clean, dry lashes and brows using the applicator brush. Use consistently for best results.',
   'Sparse lashes and brows', true, false, false, 13),

  ('nail-nourishing-serum', 'Nail Nourishing Serum', 'body', 'Body Care', 120, 'products/img14.png',
   'Strengthens, lengthens and protects natural nails.',
   'Zeina Nail Nourishing Serum is a daily nail treatment designed to strengthen and help nails appear longer and healthier.',
   array['Helps strengthen brittle nails','Supports nail length appearance','Nourishes cuticles','Easy applicator brush'],
   array['Biotin','Vitamin E','Sweet Almond Oil','Argan Oil','Jojoba Oil','Keratin'],
   'Apply directly to clean nails and cuticles once daily. Allow to absorb fully.',
   'Brittle and weak nails', true, false, false, 14),

  ('hand-therapy-cream', 'Hand Therapy Cream', 'body', 'Body Care', 125, 'products/img7.png',
   'Rich hand cream that softens and protects dry hands.',
   'Zeina Hand Therapy Cream is a rich yet fast-absorbing cream that deeply nourishes dry hands, leaving them soft, smooth and protected.',
   array['Deeply nourishes dry hands','Fast-absorbing, non-greasy','Softens rough skin','Protects the skin barrier'],
   array['Shea Butter','Glycerin','Sweet Almond Oil','Vitamin E','Panthenol'],
   'Massage a small amount into hands as often as needed, especially after washing.',
   'Dry and rough hands', true, false, false, 15),

  ('foot-therapy-cream', 'Foot Therapy Cream', 'body', 'Body Care', 125, 'products/img11.png',
   'Intensive cream that softens cracked heels and dry feet.',
   'Zeina Foot Therapy Cream is an intensive treatment that softens cracked heels and rough skin, leaving feet smooth and comfortable.',
   array['Softens cracked heels','Intensely moisturizes dry feet','Smooths rough skin','Soothes tired feet'],
   array['Urea','Shea Butter','Glycerin','Coconut Oil','Vitamin E'],
   'Massage into clean, dry feet, focusing on heels and rough areas. Use daily, ideally before bed.',
   'Dry and cracked feet', true, false, false, 16),

  ('lip-therapy-balm', 'Lip Therapy Balm', 'body', 'Body Care', 50, 'products/img8.png',
   'Nourishing balm for soft, hydrated, healthy lips.',
   'Zeina Lip Therapy Balm soothes and hydrates dry, chapped lips with a blend of nourishing butters and oils for lasting softness.',
   array['Hydrates dry, chapped lips','Soothes and softens','Long-lasting comfort','Lightweight, non-sticky'],
   array['Shea Butter','Beeswax','Sweet Almond Oil','Vitamin E','Coconut Oil'],
   'Apply to lips as often as needed throughout the day.',
   'Dry and chapped lips', true, false, false, 17);

-- ------------------------------------------------------------- product sizes
insert into public.product_sizes (product_slug, label, price, sort_order) values
  ('collagen-face-cleanser', '150 ml', 130, 1),
  ('tea-tree-face-cleanser', '150 ml', 130, 1),
  ('centella-moisturizing-cream', '50 g', 160, 1),
  ('niacinamide-serum', '30 ml', 180, 1),
  ('hyaluronic-collagen-serum', '30 ml', 260, 1),
  ('sunscreen-spf50', '50 ml', 180, 1),
  ('collagen-scrub', '100 g', 90, 1),
  ('sulphate-free-shampoo', '220 ml', 150, 1),
  ('sulphate-free-shampoo', '500 ml', 250, 2),
  ('argan-conditioner', '220 ml', 130, 1),
  ('argan-conditioner', '500 ml', 200, 2),
  ('glow-hair-serum', '30 ml', 150, 1),
  ('glow-hair-serum', '50 ml', 200, 2),
  ('anti-hair-loss-serum', '30 ml', 210, 1),
  ('roll-on-deodorant', '50 ml', 100, 1),
  ('eyelashes-eyebrows-serum', '10 ml', 130, 1),
  ('nail-nourishing-serum', '5 ml', 120, 1),
  ('hand-therapy-cream', '60 ml', 125, 1),
  ('foot-therapy-cream', '50 g', 125, 1),
  ('lip-therapy-balm', '10 g', 50, 1);

-- ------------------------------------------------------------------ articles
insert into public.articles (slug, title, excerpt, image, tag, read_time, content, sort_order) values
  ('choose-cleanser', 'How to choose the right cleanser for your skin type',
   'A short guide to finding the gentle, effective cleanser that truly suits your skin.',
   'articles/article-1.jpg', 'Skin Tips', '4 min read',
   array[
     'Choosing the right cleanser is the first - and most important - step of any natural skincare ritual. The wrong formula can leave skin tight, dry or unbalanced, while the right one gently lifts impurities without stripping the skin''s protective barrier.',
     'For oily or acne-prone skin, look for purifying cleansers with tea tree, salicylic acid or niacinamide. They help control excess oil while keeping the skin soft.',
     'For dry or sensitive skin, choose creamy, hydrating cleansers with collagen, aloe vera and glycerin. They cleanse softly and leave skin feeling smooth and comfortable.',
     'For combination skin, a balanced daily cleanser with mild plant-based surfactants works best. Use lukewarm water, massage gently for 30 seconds, and follow with a moisturizer to lock hydration in.'
   ], 1),
  ('natural-glow', 'Natural routines for everyday glowing skin',
   'Simple, slow rituals using natural ingredients to bring out your skin''s own glow.',
   'articles/article-2.jpg', 'Rituals', '5 min read',
   array[
     'Glowing skin is built one quiet ritual at a time. The goal isn''t a complicated routine but a few thoughtful steps repeated daily with care.',
     'Begin with a gentle cleanse morning and evening to remove buildup. Follow with a hydrating serum like hyaluronic acid + collagen to plump and refresh the skin.',
     'A lightweight moisturizer with centella or shea butter seals everything in. Finish your morning with SPF50+ - sun protection is the single most powerful glow step you can add.',
     'Once a week, gently exfoliate with a sugar-based scrub to renew the surface of the skin. Be kind, be consistent - the glow will follow.'
   ], 2),
  ('body-care', 'Simple body care tips using natural products',
   'How to build a calming body care ritual that feels like self-care, not a chore.',
   'articles/article-3.jpg', 'Body', '3 min read',
   array[
     'Body care is more than a step - it''s a moment to slow down. A few minutes of intentional care can transform your skin and your mood.',
     'After every shower, apply body lotion to slightly damp skin to lock in moisture. For very dry areas like elbows, hands and feet, layer with a richer therapy cream.',
     'Don''t forget the small rituals: a nail nourishing serum at bedtime, a lip balm on your nightstand, a roll-on deodorant that respects your skin. Small, kind, daily.'
   ], 3);

-- ------------------------------------------------------------------- reviews
insert into public.reviews (id, name, rating, text, sort_order) values
  ('rev-1', 'Layla M.', 5, 'The Centella Cream transformed my skin in two weeks - it feels softer and looks visibly calmer.', 1),
  ('rev-2', 'Sara K.', 5, 'I love the Glow Hair Serum - my hair is shinier and so much less frizzy after blow drying.', 2),
  ('rev-3', 'Noor A.', 5, 'Beautiful packaging and even more beautiful products. The Hand Therapy Cream is a daily must.', 3);

-- ------------------------------------------------------- homepage hero slides
insert into public.homepage_hero_slides
  (image, eyebrow, title, subtitle, cta_label, cta_link, secondary_label, secondary_link, sort_order)
values
  ('hero/hero.jpg', 'Natural · Gentle · Pure', 'Natural Beauty Starts Here.',
   'Carefully crafted skincare made from natural ingredients - free from harsh chemicals, kind to your skin, hair and body every day.',
   'Shop Now', '/shop', 'Explore Products', '/shop', 1),
  ('hero/hero.jpg', 'Skin · Hair · Body', 'Rituals your skin will love.',
   'Plant-based actives, small batches and honest formulas. Discover the everyday care made for you.',
   'Browse Collection', '/shop', 'Read our story', '/about', 2);

-- --------------------------------------------------------- homepage why cards
insert into public.homepage_why_cards (icon, title, text, sort_order) values
  ('Leaf', 'Natural Ingredients', 'Plant-based actives sourced with intention.', 1),
  ('ShieldCheck', 'No Harsh Chemicals', 'Free from parabens, sulfates and silicones.', 2),
  ('Heart', 'Gentle on Skin', 'Soft, balanced formulas the skin truly loves.', 3),
  ('Sparkles', 'Premium Quality', 'Small batches, finished with care.', 4),
  ('Droplets', 'Carefully Formulated', 'Crafted by our team of natural beauty experts.', 5),
  ('Truck', 'Cash on Delivery', 'Pay when your order arrives at your door.', 6);

-- ---------------------------------------------------------- homepage settings
insert into public.homepage_settings
  (id, cta_heading, cta_text, cta_primary_label, cta_primary_link,
   cta_secondary_label, cta_secondary_link, cta_show_whatsapp, sections)
values
  (1, 'Ready to begin your natural ritual?',
   'Place an order and pay on delivery, or message us on WhatsApp for personalised advice.',
   'Order Now', '/shop', 'Contact Us', '/contact', true,
   '{"bestSellers":true,"categories":true,"whyZeina":true,"articles":true,"reviews":true,"cta":true}'::jsonb);

-- ============================================================================
-- Bundles feature (ADDITIVE) — see migration 20260608000001_bundles.sql for the
-- full rationale. `bundle_products` joins on products(slug) because this schema
-- has no integer product id. Admin images are stored inline (data: URLs) and
-- `site_settings` holds durable site-wide config. RLS on, no policies.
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
