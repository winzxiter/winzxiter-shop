create extension if not exists pgcrypto;

create type public.user_role as enum ('customer', 'reseller', 'admin');
create type public.order_status as enum ('awaiting_payment', 'paid', 'processing', 'completed', 'failed', 'expired', 'cancelled');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique not null,
  display_name text not null default 'Pengguna',
  role public.user_role not null default 'customer',
  created_at timestamptz not null default now()
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text not null default '',
  image_url text,
  category_id uuid references public.categories(id) on delete set null,
  cost_price integer not null default 0 check (cost_price >= 0),
  customer_price integer not null default 0 check (customer_price >= 0),
  reseller_price integer not null default 0 check (reseller_price >= 0),
  stock integer not null default 0 check (stock >= 0),
  active boolean not null default true,
  provider_product_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.reseller_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  note text not null default '',
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id),
  order_code text not null unique,
  total integer not null check (total >= 0),
  status public.order_status not null default 'awaiting_payment',
  payment_reference text,
  provider_reference text,
  provider_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  quantity integer not null check (quantity > 0),
  unit_price integer not null check (unit_price >= 0),
  provider_variant_id text
);

create table public.webhook_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  event_id text not null,
  processed_at timestamptz not null default now(),
  unique(provider, event_id)
);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  target text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index products_active_idx on public.products(active);
create index orders_user_created_idx on public.orders(user_id, created_at desc);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles(id, email, display_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'display_name', 'Pengguna'));
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.reseller_applications enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.webhook_events enable row level security;
alter table public.audit_logs enable row level security;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

create policy "profiles own or admin read" on public.profiles for select using (id = auth.uid() or public.is_admin());
create policy "profiles own update" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid() and role = (select p.role from public.profiles p where p.id = auth.uid()));
create policy "categories public read active" on public.categories for select using (active or public.is_admin());
create policy "products public read active" on public.products for select using (active or public.is_admin());
create policy "admin manage categories" on public.categories for all using (public.is_admin()) with check (public.is_admin());
create policy "admin manage products" on public.products for all using (public.is_admin()) with check (public.is_admin());
create policy "applications own read" on public.reseller_applications for select using (user_id = auth.uid() or public.is_admin());
create policy "applications own create" on public.reseller_applications for insert with check (user_id = auth.uid());
create policy "admin review applications" on public.reseller_applications for update using (public.is_admin()) with check (public.is_admin());
create policy "orders own or admin read" on public.orders for select using (user_id = auth.uid() or public.is_admin());
create policy "order items own or admin read" on public.order_items for select using (
  public.is_admin() or exists(select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid())
);
create policy "admin read webhook events" on public.webhook_events for select using (public.is_admin());
create policy "admin read audit" on public.audit_logs for select using (public.is_admin());

insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

create policy "public view product images" on storage.objects for select
using (bucket_id = 'product-images');
create policy "admin upload product images" on storage.objects for insert
with check (bucket_id = 'product-images' and public.is_admin());
create policy "admin update product images" on storage.objects for update
using (bucket_id = 'product-images' and public.is_admin());
create policy "admin delete product images" on storage.objects for delete
using (bucket_id = 'product-images' and public.is_admin());


-- Order creation is limited to the signed-in owner; payment/provider state is
-- changed only by trusted server-side service-role code after verification.
create policy "users create own orders" on public.orders
for insert with check (user_id = auth.uid());
create policy "users create own order items" on public.order_items
for insert with check (
  exists(select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid())
);
create policy "admin update profiles" on public.profiles
for update using (public.is_admin()) with check (public.is_admin());

create or replace function public.get_leaderboard(p_period text default 'all')
returns table(display_name text, total_spent bigint)
language sql stable security definer set search_path = public as $$
  select
    case
      when length(coalesce(p.display_name, '')) <= 3 then 'U***'
      else left(p.display_name, 2) || '***'
    end as display_name,
    sum(o.total)::bigint as total_spent
  from public.orders o
  join public.profiles p on p.id = o.user_id
  where o.status = 'completed'
    and (
      p_period = 'all'
      or (p_period = 'daily' and o.created_at >= date_trunc('day', now()))
      or (p_period = 'weekly' and o.created_at >= date_trunc('week', now()))
      or (p_period = 'monthly' and o.created_at >= date_trunc('month', now()))
    )
  group by p.id, p.display_name
  order by sum(o.total) desc
  limit 20;
$$;
grant execute on function public.get_leaderboard(text) to anon, authenticated;
