-- Row Level Security sur toutes les tables.
-- Toute écriture sensible passe par les fonctions SECURITY DEFINER de 0002.

alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.carts enable row level security;
alter table public.cart_items enable row level security;
alter table public.delivery_zones enable row level security;
alter table public.shop_settings enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_status_history enable row level security;
alter table public.payments enable row level security;
alter table public.payment_events enable row level security;
alter table public.audit_logs enable row level security;

-- profiles : chacun voit et modifie le sien ; le rôle n'est jamais modifiable par le client.
create policy profiles_select on public.profiles for select to authenticated
  using (id = (select auth.uid()) or public.is_admin());
create policy profiles_update on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
revoke update on public.profiles from authenticated, anon;
grant update (full_name, phone) on public.profiles to authenticated;
revoke insert, delete on public.profiles from authenticated, anon;

-- catalogue : lecture publique, écriture admin.
create policy categories_read on public.categories for select to anon, authenticated using (true);
create policy categories_admin on public.categories for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy products_read on public.products for select to anon, authenticated using (true);
create policy products_admin on public.products for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy product_images_read on public.product_images for select to anon, authenticated using (true);
create policy product_images_admin on public.product_images for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- panier : lecture et suppression des siens ; ajout uniquement via reserve_product().
create policy carts_select on public.carts for select to authenticated
  using (user_id = (select auth.uid()));
create policy cart_items_select on public.cart_items for select to authenticated
  using (cart_id in (select id from public.carts where user_id = (select auth.uid())));
create policy cart_items_delete on public.cart_items for delete to authenticated
  using (cart_id in (select id from public.carts where user_id = (select auth.uid())));
revoke insert, update on public.cart_items from authenticated, anon;
revoke insert, update, delete on public.carts from authenticated, anon;

-- livraison et boutique.
create policy zones_read on public.delivery_zones for select to anon, authenticated
  using (active or public.is_admin());
create policy zones_admin on public.delivery_zones for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy shop_settings_read on public.shop_settings for select to anon, authenticated using (true);
create policy shop_settings_admin on public.shop_settings for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- commandes : lecture des siennes (ou admin). Aucune écriture directe.
create policy orders_select on public.orders for select to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());
create policy order_items_select on public.order_items for select to authenticated
  using (exists (
    select 1 from public.orders o
    where o.id = order_id and (o.user_id = (select auth.uid()) or public.is_admin())
  ));
create policy order_history_select on public.order_status_history for select to authenticated
  using (exists (
    select 1 from public.orders o
    where o.id = order_id and (o.user_id = (select auth.uid()) or public.is_admin())
  ));
create policy payments_select on public.payments for select to authenticated
  using (exists (
    select 1 from public.orders o
    where o.id = order_id and (o.user_id = (select auth.uid()) or public.is_admin())
  ));

-- payment_events : aucune policy, accessible uniquement avec service_role.
create policy audit_logs_select on public.audit_logs for select to authenticated
  using (public.is_admin());

revoke insert, update, delete on public.orders, public.order_items,
  public.order_status_history, public.payments, public.audit_logs
  from authenticated, anon;
revoke all on public.payment_events from authenticated, anon;

-- Storage : photos produits publiques en lecture, écriture admin, images seulement, 5 Mo max.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 5242880,
        array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy product_images_storage_admin on storage.objects for all to authenticated
  using (bucket_id = 'product-images' and public.is_admin())
  with check (bucket_id = 'product-images' and public.is_admin());
