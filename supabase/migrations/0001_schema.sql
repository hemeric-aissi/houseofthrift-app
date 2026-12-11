-- House of Thrift : schéma de base.
-- Les prix sont des entiers en FCFA. Chaque pièce est un exemplaire unique (stock = 1).

create type public.user_role as enum ('customer', 'admin');
create type public.product_status as enum ('available', 'sold');
create type public.product_condition as enum ('neuf', 'tres_bon', 'bon', 'correct');
create type public.delivery_method as enum ('pickup', 'delivery');
-- awaiting_payment : commande créée, paiement non confirmé par le webhook.
-- pending : payée, en attente de traitement par l'admin (« En attente »).
-- shipping : « En livraison » ou « Prête à retirer » selon le mode de réception.
create type public.order_status as enum (
  'awaiting_payment', 'pending', 'accepted', 'shipping', 'delivered', 'refused', 'cancelled'
);
create type public.payment_method as enum ('mtn_momo', 'moov_money');
create type public.payment_status as enum (
  'pending', 'paid', 'failed', 'refund_pending', 'refunded'
);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '' check (char_length(full_name) <= 120),
  phone text check (phone is null or char_length(phone) <= 20),
  role public.user_role not null default 'customer',
  created_at timestamptz not null default now()
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 60),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  position int not null default 0
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  description text not null default '' check (char_length(description) <= 2000),
  price_fcfa int not null check (price_fcfa >= 0),
  size text not null check (char_length(size) between 1 and 20),
  condition public.product_condition not null default 'bon',
  category_id uuid references public.categories (id) on delete set null,
  stock int not null default 1 check (stock >= 0),
  status public.product_status not null default 'available',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- un article vendu n'a plus de stock, un article disponible en a
  check ((status = 'sold') = (stock = 0))
);
create index products_status_idx on public.products (status, created_at desc);
create index products_category_idx on public.products (category_id);

create table public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  path text not null,
  position int not null default 0,
  created_at timestamptz not null default now()
);
create index product_images_product_idx on public.product_images (product_id, position);

create table public.carts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- unique (product_id) : une pièce unique ne peut être réservée que dans un seul panier.
create table public.cart_items (
  id uuid primary key default gen_random_uuid(),
  cart_id uuid not null references public.carts (id) on delete cascade,
  product_id uuid not null unique references public.products (id) on delete cascade,
  reserved_until timestamptz not null,
  created_at timestamptz not null default now()
);
create index cart_items_cart_idx on public.cart_items (cart_id);
create index cart_items_reserved_idx on public.cart_items (reserved_until);

create table public.delivery_zones (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(name) between 1 and 80),
  fee_fcfa int not null check (fee_fcfa >= 0),
  active boolean not null default true,
  position int not null default 0
);

create table public.shop_settings (
  id boolean primary key default true check (id),
  address text not null default '',
  opening_hours text not null default '',
  phone text not null default ''
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete restrict,
  status public.order_status not null default 'awaiting_payment',
  delivery_method public.delivery_method not null,
  delivery_zone_id uuid references public.delivery_zones (id) on delete set null,
  delivery_zone_name text,
  delivery_address text,
  delivery_landmark text,
  contact_name text not null,
  contact_phone text not null,
  subtotal_fcfa int not null check (subtotal_fcfa >= 0),
  delivery_fee_fcfa int not null check (delivery_fee_fcfa >= 0),
  total_fcfa int not null check (total_fcfa >= 0),
  refusal_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (total_fcfa = subtotal_fcfa + delivery_fee_fcfa),
  check (delivery_method = 'pickup' or (delivery_zone_id is not null and delivery_address is not null))
);
create index orders_user_idx on public.orders (user_id, created_at desc);
create index orders_status_idx on public.orders (status, created_at desc);

-- Copie figée du nom et du prix au moment de la commande.
create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id uuid references public.products (id) on delete set null,
  name text not null,
  size text not null,
  price_fcfa int not null check (price_fcfa >= 0)
);
create index order_items_order_idx on public.order_items (order_id);

create table public.order_status_history (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  status public.order_status not null,
  note text,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index order_status_history_order_idx on public.order_status_history (order_id, created_at);

-- On ne conserve que les 4 derniers chiffres du numéro Mobile Money.
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete restrict,
  provider text not null,
  method public.payment_method not null,
  status public.payment_status not null default 'pending',
  amount_fcfa int not null check (amount_fcfa >= 0),
  provider_reference text unique,
  phone_last4 text check (phone_last4 is null or phone_last4 ~ '^[0-9]{4}$'),
  expires_at timestamptz not null,
  paid_at timestamptz,
  created_at timestamptz not null default now()
);
create index payments_order_idx on public.payments (order_id);

-- Idempotence des webhooks : (provider, event_id) unique.
create table public.payment_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  event_id text not null,
  payload jsonb not null,
  received_at timestamptz not null default now(),
  unique (provider, event_id)
);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles (id) on delete set null,
  action text not null,
  entity text not null,
  entity_id uuid,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index audit_logs_created_idx on public.audit_logs (created_at desc);
