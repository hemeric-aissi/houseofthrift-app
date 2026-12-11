-- Droits explicites par rôle. La RLS (0003) filtre ensuite les lignes visibles ou modifiables.

grant usage on schema public to anon, authenticated;

-- Lecture publique du catalogue et des infos boutique.
grant select on public.categories, public.products, public.product_images,
  public.delivery_zones, public.shop_settings to anon, authenticated;

-- Lecture des données privées (filtrées par RLS).
grant select on public.profiles, public.carts, public.cart_items, public.orders,
  public.order_items, public.order_status_history, public.payments, public.audit_logs
  to authenticated;

-- Écritures : le client ne modifie que son profil et supprime ses articles de panier.
grant update (full_name, phone) on public.profiles to authenticated;
grant delete on public.cart_items to authenticated;

-- Écritures admin (les policies RLS les réservent au rôle admin).
grant insert, update, delete on public.categories, public.products, public.product_images,
  public.delivery_zones to authenticated;
grant update on public.shop_settings to authenticated;
