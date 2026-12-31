-- Magondi Online Sales: Secure Schema, Dynamic Storefront & RLS (Busia District)
create table if not exists public.banner_slides (
  id uuid primary key default gen_random_uuid(),
  badge text not null default 'NEW DROP',
  title text not null,
  subtitle text not null default '',
  image_url text not null,
  cta_label text not null default 'Shop Now',
  target_category text not null default 'All',
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  subtitle text not null default '',
  image_url text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 2 and 120),
  description text not null default '',
  category text not null,
  price_ugx integer not null check (price_ugx > 0),
  sale_price_ugx integer check (sale_price_ugx is null or (sale_price_ugx > 0 and sale_price_ugx < price_ugx)),
  flash_deal_ends_at timestamptz,
  is_trending boolean not null default false,
  stock_quantity integer not null default 1 check (stock_quantity >= 0),
  material text not null default '',
  sizes text[] not null default array['S','M','L','XL'],
  colors text[] not null default array['Black'],
  image_url text not null,
  gallery_images text[] not null default array[]::text[],
  created_at timestamptz not null default now()
);

create index if not exists products_category_idx on public.products (category);
create index if not exists products_created_at_idx on public.products (created_at desc);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text not null default '',
  phone text not null default '',
  role text not null default 'customer' check (role in ('customer', 'admin')),
  created_at timestamptz not null default now()
);

create table if not exists public.store_settings (
  id integer primary key default 1 check (id = 1),
  store_name text not null default 'Magondi Online Sales',
  whatsapp_number text not null default '256789952611',
  tagline text not null default 'Quality Fashion, Footwear & Everyday Goods in Busia District',
  delivery_note text not null default 'Fast delivery across Busia Town, Majanji, Dabani, Lumino & Busia Border.',
  district text not null default 'Busia District, Eastern Uganda',
  physical_address text not null default 'Main Street, Busia Town Council, Busia District',
  support_email text not null default 'magondionlinesales@gmail.com',
  terms_text text not null default 'All orders are confirmed via WhatsApp before dispatch. Cash on delivery or Mobile Money is accepted within Busia District.'
);

insert into public.store_settings (id) values (1) on conflict (id) do nothing;

alter table public.banner_slides enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.profiles enable row level security;
alter table public.store_settings enable row level security;

-- Helper: only users with app_metadata.role = 'admin' can mutate catalog/banners/settings
create or replace function public.is_admin()
returns boolean
language sql
stable
as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false);
$$;

-- Public read access for storefront
create policy "Public read banners" on public.banner_slides for select to anon, authenticated using (true);
create policy "Admin write banners" on public.banner_slides for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "Public read categories" on public.categories for select to anon, authenticated using (true);
create policy "Admin write categories" on public.categories for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "Public read products" on public.products for select to anon, authenticated using (true);
create policy "Admin write products" on public.products for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "Public read settings" on public.store_settings for select to anon, authenticated using (true);
create policy "Admin update settings" on public.store_settings for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- Profiles: users read/update own profile; admin reads all for user count
create policy "Own profile select" on public.profiles for select to authenticated using ((select auth.uid()) = id or public.is_admin());
create policy "Own profile insert" on public.profiles for insert to authenticated with check ((select auth.uid()) = id);
create policy "Own profile update" on public.profiles for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

-- Storage bucket
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

create policy "Public view images" on storage.objects for select to anon, authenticated using (bucket_id = 'product-images');
create policy "Admin upload images" on storage.objects for insert to authenticated with check (bucket_id = 'product-images' and public.is_admin());
create policy "Admin delete images" on storage.objects for delete to authenticated using (bucket_id = 'product-images' and public.is_admin());
