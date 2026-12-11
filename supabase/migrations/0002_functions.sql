-- Fonctions métier. Le prix, les frais et le stock sont toujours recalculés ici, jamais côté client.

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles where id = (select auth.uid()) and role = 'admin'
  );
$$;

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger products_touch before update on public.products
  for each row execute function public.touch_updated_at();
create trigger orders_touch before update on public.orders
  for each row execute function public.touch_updated_at();

-- Création automatique du profil à l'inscription (e-mail ou Google). Le rôle est toujours « customer ».
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (
    new.id,
    left(coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''), 120)
  );
  return new;
end;
$$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Réserve une pièce unique 15 minutes pour l'utilisateur connecté.
create or replace function public.reserve_product(p_product_id uuid)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_cart uuid;
  v_product public.products;
  v_until timestamptz := now() + interval '15 minutes';
  v_existing public.cart_items;
begin
  if v_user is null then
    raise exception 'Connexion requise' using errcode = '28000';
  end if;

  -- verrou de ligne : sérialise les réservations concurrentes de la même pièce
  select * into v_product from public.products where id = p_product_id for update;
  if not found then
    raise exception 'Article introuvable' using errcode = 'P0002';
  end if;
  if v_product.status = 'sold' or v_product.stock < 1 then
    raise exception 'Article vendu' using errcode = 'P0001';
  end if;

  delete from public.cart_items where product_id = p_product_id and reserved_until <= now();

  insert into public.carts (user_id) values (v_user) on conflict (user_id) do nothing;
  select id into v_cart from public.carts where user_id = v_user;

  select * into v_existing from public.cart_items where product_id = p_product_id;
  if found then
    if v_existing.cart_id = v_cart then
      return v_existing.reserved_until;
    end if;
    raise exception 'Article déjà réservé' using errcode = 'P0001';
  end if;

  insert into public.cart_items (cart_id, product_id, reserved_until)
  values (v_cart, p_product_id, v_until);
  return v_until;
end;
$$;

create or replace function public.release_expired_reservations()
returns int
language sql
security definer
set search_path = ''
as $$
  with d as (delete from public.cart_items where reserved_until <= now() returning 1)
  select count(*)::int from d;
$$;

-- Transforme le panier en commande. Retourne l'identifiant de la commande.
create or replace function public.create_order_from_cart(
  p_method public.delivery_method,
  p_zone_id uuid,
  p_contact_name text,
  p_contact_phone text,
  p_address text,
  p_landmark text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_cart uuid;
  v_subtotal int;
  v_count int;
  v_fee int := 0;
  v_zone public.delivery_zones;
  v_order uuid;
begin
  if v_user is null then
    raise exception 'Connexion requise' using errcode = '28000';
  end if;
  if coalesce(trim(p_contact_name), '') = '' or coalesce(trim(p_contact_phone), '') = '' then
    raise exception 'Coordonnées incomplètes' using errcode = '22023';
  end if;

  select id into v_cart from public.carts where user_id = v_user;
  if v_cart is null then
    raise exception 'Panier vide' using errcode = 'P0001';
  end if;

  perform 1 from public.cart_items where cart_id = v_cart for update;
  delete from public.cart_items where cart_id = v_cart and reserved_until <= now();

  select coalesce(sum(p.price_fcfa), 0), count(*)
    into v_subtotal, v_count
  from public.cart_items ci
  join public.products p on p.id = ci.product_id
  where ci.cart_id = v_cart and p.status = 'available';

  if v_count = 0 then
    raise exception 'Panier vide ou réservation expirée' using errcode = 'P0001';
  end if;

  if p_method = 'delivery' then
    select * into v_zone from public.delivery_zones where id = p_zone_id and active;
    if not found then
      raise exception 'Livraison indisponible hors de Cotonou' using errcode = 'P0001';
    end if;
    if coalesce(trim(p_address), '') = '' then
      raise exception 'Adresse requise' using errcode = '22023';
    end if;
    v_fee := v_zone.fee_fcfa;
  end if;

  insert into public.orders (
    user_id, delivery_method, delivery_zone_id, delivery_zone_name, delivery_address,
    delivery_landmark, contact_name, contact_phone, subtotal_fcfa, delivery_fee_fcfa, total_fcfa
  ) values (
    v_user, p_method,
    case when p_method = 'delivery' then v_zone.id end,
    case when p_method = 'delivery' then v_zone.name end,
    case when p_method = 'delivery' then left(trim(p_address), 300) end,
    case when p_method = 'delivery' then left(nullif(trim(coalesce(p_landmark, '')), ''), 200) end,
    left(trim(p_contact_name), 120), left(trim(p_contact_phone), 20),
    v_subtotal, v_fee, v_subtotal + v_fee
  ) returning id into v_order;

  insert into public.order_items (order_id, product_id, name, size, price_fcfa)
  select v_order, p.id, p.name, p.size, p.price_fcfa
  from public.cart_items ci
  join public.products p on p.id = ci.product_id
  where ci.cart_id = v_cart and p.status = 'available';

  -- la réservation couvre le temps du paiement
  update public.cart_items
    set reserved_until = greatest(reserved_until, now() + interval '10 minutes')
  where cart_id = v_cart;

  insert into public.order_status_history (order_id, status, created_by)
  values (v_order, 'awaiting_payment', v_user);

  return v_order;
end;
$$;

-- Appelée uniquement par le webhook (clé service_role). Idempotente.
-- Retourne 'ok', 'already_paid' ou 'needs_refund' (pièce vendue entre-temps).
create or replace function public.mark_payment_paid(p_payment_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_payment public.payments;
  v_order public.orders;
  v_unavailable int;
begin
  select * into v_payment from public.payments where id = p_payment_id for update;
  if not found then
    raise exception 'Paiement introuvable' using errcode = 'P0002';
  end if;
  if v_payment.status in ('paid', 'refund_pending', 'refunded') then
    return 'already_paid';
  end if;

  select * into v_order from public.orders where id = v_payment.order_id for update;

  perform 1 from public.products
    where id in (select product_id from public.order_items where order_id = v_order.id)
    for update;

  select count(*) into v_unavailable
  from public.order_items oi
  join public.products p on p.id = oi.product_id
  where oi.order_id = v_order.id and p.status <> 'available';

  if v_unavailable > 0 or v_order.status <> 'awaiting_payment' then
    update public.payments set status = 'refund_pending', paid_at = now() where id = v_payment.id;
    update public.orders set status = 'cancelled' where id = v_order.id;
    insert into public.order_status_history (order_id, status, note)
    values (v_order.id, 'cancelled', 'Article indisponible : remboursement requis');
    return 'needs_refund';
  end if;

  update public.products set status = 'sold', stock = 0
    where id in (select product_id from public.order_items where order_id = v_order.id);
  delete from public.cart_items
    where product_id in (select product_id from public.order_items where order_id = v_order.id);

  update public.payments set status = 'paid', paid_at = now() where id = v_payment.id;
  update public.orders set status = 'pending' where id = v_order.id;
  insert into public.order_status_history (order_id, status) values (v_order.id, 'pending');
  return 'ok';
end;
$$;

create or replace function public.mark_payment_failed(p_payment_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.payments set status = 'failed'
  where id = p_payment_id and status = 'pending';
$$;

create or replace function public.admin_set_order_status(p_order_id uuid, p_status public.order_status)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := (select auth.uid());
  v_order public.orders;
begin
  if not public.is_admin() then
    raise exception 'Accès refusé' using errcode = '42501';
  end if;
  select * into v_order from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'Commande introuvable' using errcode = 'P0002';
  end if;

  if not (
    (v_order.status = 'pending' and p_status = 'accepted') or
    (v_order.status = 'accepted' and p_status = 'shipping') or
    (v_order.status = 'shipping' and p_status = 'delivered')
  ) then
    raise exception 'Transition de statut invalide' using errcode = 'P0001';
  end if;

  update public.orders set status = p_status where id = p_order_id;
  insert into public.order_status_history (order_id, status, created_by)
  values (p_order_id, p_status, v_actor);
  insert into public.audit_logs (actor_id, action, entity, entity_id, details)
  values (v_actor, 'order.' || p_status, 'order', p_order_id, jsonb_build_object('from', v_order.status));
end;
$$;

-- Refus : motif obligatoire, articles remis en stock, remboursement à déclencher côté serveur.
create or replace function public.admin_refuse_order(p_order_id uuid, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := (select auth.uid());
  v_order public.orders;
begin
  if not public.is_admin() then
    raise exception 'Accès refusé' using errcode = '42501';
  end if;
  if coalesce(trim(p_reason), '') = '' then
    raise exception 'Motif obligatoire' using errcode = '22023';
  end if;
  select * into v_order from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'Commande introuvable' using errcode = 'P0002';
  end if;
  if v_order.status not in ('pending', 'accepted') then
    raise exception 'Transition de statut invalide' using errcode = 'P0001';
  end if;

  update public.orders set status = 'refused', refusal_reason = left(trim(p_reason), 500)
    where id = p_order_id;
  update public.products set status = 'available', stock = 1
    where id in (select product_id from public.order_items where order_id = p_order_id);
  update public.payments set status = 'refund_pending'
    where order_id = p_order_id and status = 'paid';
  insert into public.order_status_history (order_id, status, note, created_by)
  values (p_order_id, 'refused', left(trim(p_reason), 500), v_actor);
  insert into public.audit_logs (actor_id, action, entity, entity_id, details)
  values (v_actor, 'order.refused', 'order', p_order_id,
          jsonb_build_object('from', v_order.status, 'reason', left(trim(p_reason), 500)));
end;
$$;

-- Permissions d'exécution : rien par défaut, puis ouverture ciblée.
revoke all on function public.reserve_product(uuid) from public, anon;
revoke all on function public.release_expired_reservations() from public, anon, authenticated;
revoke all on function public.create_order_from_cart(public.delivery_method, uuid, text, text, text, text) from public, anon;
revoke all on function public.mark_payment_paid(uuid) from public, anon, authenticated;
revoke all on function public.mark_payment_failed(uuid) from public, anon, authenticated;
revoke all on function public.admin_set_order_status(uuid, public.order_status) from public, anon;
revoke all on function public.admin_refuse_order(uuid, text) from public, anon;
revoke all on function public.is_admin() from public, anon;

grant execute on function public.reserve_product(uuid) to authenticated;
grant execute on function public.create_order_from_cart(public.delivery_method, uuid, text, text, text, text) to authenticated;
grant execute on function public.admin_set_order_status(uuid, public.order_status) to authenticated;
grant execute on function public.admin_refuse_order(uuid, text) to authenticated;
grant execute on function public.is_admin() to authenticated;
-- release_expired_reservations, mark_payment_paid, mark_payment_failed : service_role uniquement.
