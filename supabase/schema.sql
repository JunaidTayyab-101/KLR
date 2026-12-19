-- KLR Law Publishers — Supabase schema.
-- Run this once in Supabase Dashboard > SQL Editor, then run seed.sql.
-- No service_role key is used by the app; RLS + RPCs enforce everything.

create extension if not exists pgcrypto;

-- ---------- tables ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null default '',
  email text not null default '',
  phone text not null default '',
  role text not null default 'customer' check (role in ('customer', 'admin')),
  created_at timestamptz not null default now()
);

create table if not exists public.categories (
  id bigint generated always as identity primary key,
  name text not null,
  description text not null default '',
  sort_order int not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.books (
  id bigint generated always as identity primary key,
  title text not null,
  author text not null default '',
  category_id bigint not null references public.categories (id),
  price int not null default 0 check (price >= 0),
  compare_at_price int check (compare_at_price is null or compare_at_price >= 0),
  stock int not null default 0 check (stock >= 0),
  unlimited boolean not null default false,
  image_ref text,
  description text not null default '',
  featured boolean not null default false,
  latest boolean not null default false,
  active boolean not null default true,
  demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.settings (
  id int primary key check (id = 1),
  data jsonb not null default '{}'::jsonb
);

create table if not exists public.orders (
  id bigint generated always as identity primary key,
  order_number text not null unique,
  customer_id uuid not null references auth.users (id),
  status text not null default 'new'
    check (status in ('new', 'processing', 'shipped', 'delivered', 'cancelled')),
  subtotal int not null,
  delivery_charge int not null default 0,
  total int not null,
  payment_method text not null check (payment_method in ('cod', 'online')),
  customer_name text not null,
  phone text not null,
  address text not null,
  area text not null default '',
  delivery_location text not null default '',
  cancel_reason text not null default '',
  stock_restored boolean not null default false,
  delivery_estimate text not null default '',
  delivery_message text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id bigint generated always as identity primary key,
  order_id bigint not null references public.orders (id) on delete cascade,
  book_id bigint references public.books (id) on delete set null,
  title text not null,
  author text not null default '',
  price int not null,
  qty int not null check (qty > 0),
  image_ref text
);

create table if not exists public.return_requests (
  id bigint generated always as identity primary key,
  order_id bigint not null references public.orders (id) on delete cascade,
  customer_id uuid not null references auth.users (id),
  reason text not null,
  status text not null default 'requested'
    check (status in ('requested', 'approved', 'rejected', 'refund_paid')),
  admin_note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- helpers ----------
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and role = 'admin'
  );
$$;

create or replace function public.admin_exists()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where role = 'admin');
$$;

-- First Admin setup: the first signed-up user to call this becomes Admin.
-- After an Admin exists it always refuses.
create or replace function public.claim_first_admin()
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Please sign in first.'; end if;
  if exists (select 1 from public.profiles where role = 'admin') then
    raise exception 'Admin account is already set. Please sign in.';
  end if;
  insert into public.profiles (id, name, email, role)
  select id, coalesce(raw_user_meta_data->>'name', 'Admin'), coalesce(email, ''), 'admin'
  from auth.users where id = auth.uid()
  on conflict (id) do update set role = 'admin';
end;
$$;

-- Profile row for every new Supabase Auth user.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, name, email, phone, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', ''),
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data->>'phone', ''),
    'customer'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- exact stock rule: place_order ----------
-- Running deduction, over-stock refused, stock 0 takes no orders,
-- per-book unlimited toggle, duplicate lines aggregated before checking,
-- payment method refused while disabled in settings. All-or-nothing.
create or replace function public.place_order(
  p_items jsonb, p_payment_method text, p_name text, p_phone text,
  p_address text, p_area text default '', p_delivery_location text default ''
)
returns bigint language plpgsql security definer set search_path = public as $$
declare
  v_settings jsonb;
  v_subtotal int := 0;
  v_delivery int := 0;
  v_order_id bigint;
  v_line record;
begin
  if auth.uid() is null then raise exception 'Please sign in to continue.'; end if;
  select data into v_settings from public.settings where id = 1;
  if p_payment_method = 'cod' and coalesce((v_settings->>'codEnabled')::boolean, true) = false then
    raise exception 'Cash on Delivery is not available right now.';
  end if;
  if p_payment_method = 'online' and coalesce((v_settings->>'onlinePaymentEnabled')::boolean, false) = false then
    raise exception 'Online Payment is coming soon and cannot be selected yet.';
  end if;
  if p_payment_method not in ('cod', 'online') then
    raise exception 'Please choose a payment method.';
  end if;
  if p_items is null or jsonb_array_length(p_items) = 0 then
    raise exception 'Your cart is empty.';
  end if;

  -- Lock book rows first (FOR UPDATE cannot combine with GROUP BY),
  -- then aggregate duplicate lines and validate stock.
  perform b.id from public.books b
  where b.id in (select (i->>'book_id')::bigint from jsonb_array_elements(p_items) i)
  order by b.id
  for update;
  for v_line in
    select b.*, sum((i->>'qty')::int) as want
    from jsonb_array_elements(p_items) i
    join public.books b on b.id = (i->>'book_id')::bigint
    group by b.id
    order by b.id
  loop
    if not v_line.active then
      raise exception 'One of the books in your cart is no longer available.';
    end if;
    if v_line.want < 1 then raise exception 'Invalid item quantity.'; end if;
    if not v_line.unlimited then
      if v_line.stock <= 0 then
        raise exception '"%" is out of stock and cannot be ordered.', v_line.title;
      end if;
      if v_line.want > v_line.stock then
        raise exception 'Only % cop% of "%" % in stock. Please reduce the quantity.',
          v_line.stock,
          case when v_line.stock = 1 then 'y' else 'ies' end,
          v_line.title,
          case when v_line.stock = 1 then 'is' else 'are' end;
      end if;
    end if;
    v_subtotal := v_subtotal + v_line.price * v_line.want;
  end loop;
  -- Any requested book that does not exist at all:
  if (select count(distinct (i->>'book_id')::bigint) from jsonb_array_elements(p_items) i)
     <> (select count(*) from public.books b
         where b.id in (select (i->>'book_id')::bigint from jsonb_array_elements(p_items) i)) then
    raise exception 'One of the books in your cart is no longer available.';
  end if;

  v_delivery := coalesce((v_settings->>'deliveryCharge')::int, 0);
  if coalesce((v_settings->>'freeDeliveryThreshold')::int, 0) > 0
     and v_subtotal >= (v_settings->>'freeDeliveryThreshold')::int then
    v_delivery := 0;
  end if;

  -- Deduct stock (running deduction).
  update public.books b
  set stock = b.stock - agg.want, updated_at = now()
  from (
    select (i->>'book_id')::bigint as book_id, sum((i->>'qty')::int) as want
    from jsonb_array_elements(p_items) i group by 1
  ) agg
  where b.id = agg.book_id and not b.unlimited;

  insert into public.orders (
    order_number, customer_id, status, subtotal, delivery_charge, total,
    payment_method, customer_name, phone, address, area, delivery_location
  ) values (
    'KLR-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 8)),
    auth.uid(), 'new', v_subtotal, v_delivery, v_subtotal + v_delivery,
    p_payment_method, p_name, p_phone, p_address,
    coalesce(p_area, ''), coalesce(p_delivery_location, '')
  ) returning id into v_order_id;

  insert into public.order_items (order_id, book_id, title, author, price, qty, image_ref)
  select v_order_id, b.id, b.title, b.author, b.price, agg.want, b.image_ref
  from (
    select (i->>'book_id')::bigint as book_id, sum((i->>'qty')::int) as want
    from jsonb_array_elements(p_items) i group by 1
  ) agg
  join public.books b on b.id = agg.book_id;

  return v_order_id;
end;
$$;

-- Cancel (customer own order, or Admin) restoring stock exactly once.
create or replace function public.cancel_order(p_order_id bigint, p_reason text default '')
returns void language plpgsql security definer set search_path = public as $$
declare v_order public.orders%rowtype;
begin
  select * into v_order from public.orders where id = p_order_id for update;
  if not found or (v_order.customer_id <> auth.uid() and not public.is_admin()) then
    raise exception 'Order not found.';
  end if;
  if v_order.status not in ('new', 'processing') then
    raise exception 'Only New or Processing orders can be cancelled.';
  end if;
  update public.orders
  set status = 'cancelled', cancel_reason = coalesce(p_reason, ''), updated_at = now()
  where id = p_order_id;
  if not v_order.stock_restored then
    update public.books b
    set stock = b.stock + agg.qty, updated_at = now()
    from (
      select book_id, sum(qty) as qty from public.order_items
      where order_id = p_order_id and book_id is not null group by book_id
    ) agg
    where b.id = agg.book_id and not b.unlimited;
    update public.orders set stock_restored = true where id = p_order_id;
  end if;
end;
$$;

-- Admin order update: forward-only status flow, cancel restores stock once.
create or replace function public.admin_update_order(
  p_order_id bigint, p_status text, p_cancel_reason text default '',
  p_delivery_estimate text default '', p_delivery_message text default ''
)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_order public.orders%rowtype;
  v_flow text[] := array['new', 'processing', 'shipped', 'delivered'];
begin
  if not public.is_admin() then raise exception 'Admin sign-in required.'; end if;
  select * into v_order from public.orders where id = p_order_id for update;
  if not found then raise exception 'Order not found.'; end if;
  if v_order.status = 'cancelled' then raise exception 'A cancelled order cannot be changed.'; end if;
  if p_status = 'cancelled' then
    if coalesce(trim(p_cancel_reason), '') = '' then
      raise exception 'Please write a cancellation reason.';
    end if;
    perform public.cancel_order(p_order_id, p_cancel_reason);
  else
    if array_position(v_flow, p_status) is null
       or array_position(v_flow, p_status) < array_position(v_flow, v_order.status) then
      raise exception 'Order status can only move forward.';
    end if;
    update public.orders set status = p_status, updated_at = now() where id = p_order_id;
  end if;
  update public.orders
  set delivery_estimate = coalesce(p_delivery_estimate, ''),
      delivery_message = coalesce(p_delivery_message, ''), updated_at = now()
  where id = p_order_id;
end;
$$;

-- ---------- RLS ----------
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.books enable row level security;
alter table public.settings enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.return_requests enable row level security;

drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select
  using (id = auth.uid() or public.is_admin());
drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles for update
  using (id = auth.uid()) with check (id = auth.uid() and role = 'customer');

drop policy if exists categories_select on public.categories;
create policy categories_select on public.categories for select
  using (active or public.is_admin());
drop policy if exists categories_admin_write on public.categories;
create policy categories_admin_write on public.categories for all
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists books_select on public.books;
create policy books_select on public.books for select
  using (active or public.is_admin());
drop policy if exists books_admin_write on public.books;
create policy books_admin_write on public.books for all
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists settings_select on public.settings;
create policy settings_select on public.settings for select using (true);
drop policy if exists settings_admin_write on public.settings;
create policy settings_admin_write on public.settings for all
  using (public.is_admin()) with check (public.is_admin());

-- Orders are created only through place_order (no direct insert policy).
drop policy if exists orders_select on public.orders;
create policy orders_select on public.orders for select
  using (customer_id = auth.uid() or public.is_admin());

drop policy if exists order_items_select on public.order_items;
create policy order_items_select on public.order_items for select
  using (exists (
    select 1 from public.orders o
    where o.id = order_id and (o.customer_id = auth.uid() or public.is_admin())
  ));

drop policy if exists returns_select on public.return_requests;
create policy returns_select on public.return_requests for select
  using (customer_id = auth.uid() or public.is_admin());
drop policy if exists returns_insert_own on public.return_requests;
create policy returns_insert_own on public.return_requests for insert
  with check (customer_id = auth.uid());
drop policy if exists returns_admin_write on public.return_requests;
create policy returns_admin_write on public.return_requests for update
  using (public.is_admin()) with check (public.is_admin());

-- ---------- storage: Admin image uploads ----------
insert into storage.buckets (id, name, public)
values ('book-images', 'book-images', true)
on conflict (id) do nothing;

drop policy if exists book_images_public_read on storage.objects;
create policy book_images_public_read on storage.objects for select
  using (bucket_id = 'book-images');
drop policy if exists book_images_admin_insert on storage.objects;
create policy book_images_admin_insert on storage.objects for insert
  with check (bucket_id = 'book-images' and public.is_admin());
drop policy if exists book_images_admin_update on storage.objects;
create policy book_images_admin_update on storage.objects for update
  using (bucket_id = 'book-images' and public.is_admin());
drop policy if exists book_images_admin_delete on storage.objects;
create policy book_images_admin_delete on storage.objects for delete
  using (bucket_id = 'book-images' and public.is_admin());

-- ---------- grants (RLS policies above still apply) ----------
grant usage on schema public to anon, authenticated;
grant select on public.categories, public.books, public.settings to anon, authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select on public.orders, public.order_items to authenticated;
grant select, insert, update on public.return_requests to authenticated;
grant insert, update, delete on public.categories, public.books, public.settings to authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;
grant execute on function public.is_admin(), public.admin_exists(), public.claim_first_admin(),
  public.place_order(jsonb, text, text, text, text, text, text),
  public.cancel_order(bigint, text),
  public.admin_update_order(bigint, text, text, text, text)
  to anon, authenticated;
