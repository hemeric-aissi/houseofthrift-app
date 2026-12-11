-- Tests RLS : à coller dans Supabase > SQL Editor puis Run.
-- Un seul bloc : il lève toujours une exception finale, ce qui annule toutes les écritures.
--   Succès : « RLS OK : N vérifications »   Échec : « RLS KO : <tests en échec> »

do $$
declare
  v_fail text := '';
  v_total int := 0;
  v_count int;
  v_rows int;
  v_order uuid;
  v_a text := '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
  v_b text := '{"sub":"00000000-0000-0000-0000-0000000000b2","role":"authenticated"}';
  v_admin text := '{"sub":"00000000-0000-0000-0000-0000000000c3","role":"authenticated"}';
begin
  insert into auth.users (id, instance_id, aud, role, email) values
    ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'a@test.local'),
    ('00000000-0000-0000-0000-0000000000b2', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'b@test.local'),
    ('00000000-0000-0000-0000-0000000000c3', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'admin@test.local');
  update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-0000000000c3';
  insert into public.products (id, name, price_fcfa, size) values
    ('10000000-0000-0000-0000-000000000001', 'Robe test', 12000, 'M'),
    ('10000000-0000-0000-0000-000000000002', 'Veste test', 20000, 'L');

  -- Client A : réserve et commande (retrait).
  perform set_config('request.jwt.claims', v_a, true);
  set local role authenticated;
  perform public.reserve_product('10000000-0000-0000-0000-000000000001');
  v_order := public.create_order_from_cart('pickup', null, 'Client A', '+22990000000', null, null);

  select count(*) into v_count from public.orders;
  v_total := v_total + 1;
  if v_count <> 1 then v_fail := v_fail || 'A voit sa commande ; '; end if;

  select count(*) into v_count from public.cart_items;
  v_total := v_total + 1;
  if v_count <> 1 then v_fail := v_fail || 'A voit son panier ; '; end if;

  -- A ne peut pas devenir admin.
  v_total := v_total + 1;
  begin
    update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-0000000000a1';
    v_fail := v_fail || 'A a modifié son rôle ; ';
  exception when insufficient_privilege then
    null;
  end;

  -- A ne peut pas modifier un prix (0 ligne ou refus).
  v_total := v_total + 1;
  begin
    update public.products set price_fcfa = 1 where id = '10000000-0000-0000-0000-000000000001';
    get diagnostics v_rows = row_count;
    if v_rows <> 0 then v_fail := v_fail || 'A a modifié un prix ; '; end if;
  exception when insufficient_privilege then
    null;
  end;

  -- A ne peut pas modifier une commande.
  v_total := v_total + 1;
  begin
    update public.orders set status = 'delivered';
    v_fail := v_fail || 'A a modifié une commande ; ';
  exception when insufficient_privilege then
    null;
  end;

  -- Client B : ne voit rien de A.
  reset role;
  perform set_config('request.jwt.claims', v_b, true);
  set local role authenticated;

  select count(*) into v_count from public.orders;
  v_total := v_total + 1;
  if v_count <> 0 then v_fail := v_fail || 'B voit les commandes de A ; '; end if;

  select count(*) into v_count from public.order_items;
  v_total := v_total + 1;
  if v_count <> 0 then v_fail := v_fail || 'B voit les lignes de A ; '; end if;

  select count(*) into v_count from public.cart_items;
  v_total := v_total + 1;
  if v_count <> 0 then v_fail := v_fail || 'B voit le panier de A ; '; end if;

  select count(*) into v_count from public.profiles;
  v_total := v_total + 1;
  if v_count <> 1 then v_fail := v_fail || 'B voit d''autres profils ; '; end if;

  select count(*) into v_count from public.audit_logs;
  v_total := v_total + 1;
  if v_count <> 0 then v_fail := v_fail || 'B voit le journal d''audit ; '; end if;

  v_total := v_total + 1;
  begin
    perform public.reserve_product('10000000-0000-0000-0000-000000000001');
    v_fail := v_fail || 'B a réservé une pièce déjà réservée ; ';
  exception when others then
    null;
  end;

  v_total := v_total + 1;
  begin
    perform public.admin_refuse_order(v_order, 'x');
    v_fail := v_fail || 'B a refusé une commande ; ';
  exception when others then
    null;
  end;

  -- Anonyme : catalogue lisible, aucune donnée privée.
  reset role;
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  set local role anon;

  select count(*) into v_count from public.products;
  v_total := v_total + 1;
  if v_count < 2 then v_fail := v_fail || 'Anonyme ne lit pas le catalogue ; '; end if;

  v_total := v_total + 1;
  begin
    select count(*) into v_count from public.orders;
    if v_count <> 0 then v_fail := v_fail || 'Anonyme voit des commandes ; '; end if;
  exception when insufficient_privilege then
    null;
  end;

  -- Admin : voit les commandes ; le refus est invalide tant que la commande n'est pas payée.
  reset role;
  perform set_config('request.jwt.claims', v_admin, true);
  set local role authenticated;

  select count(*) into v_count from public.orders;
  v_total := v_total + 1;
  if v_count <> 1 then v_fail := v_fail || 'Admin ne voit pas les commandes ; '; end if;

  v_total := v_total + 1;
  begin
    perform public.admin_refuse_order(v_order, 'test');
    v_fail := v_fail || 'Refus accepté sur commande non payée ; ';
  exception when others then
    null;
  end;

  reset role;
  if v_fail <> '' then
    raise exception 'RLS KO : %', v_fail;
  end if;
  raise exception 'RLS OK : % vérifications', v_total;
end $$;
