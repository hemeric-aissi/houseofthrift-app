-- Données initiales. Les tarifs sont des valeurs d'exemple, modifiables dans l'admin.

insert into public.categories (name, slug, position) values
  ('Robes', 'robes', 1),
  ('Hauts', 'hauts', 2),
  ('Pantalons', 'pantalons', 3),
  ('Vestes', 'vestes', 4),
  ('Accessoires', 'accessoires', 5)
on conflict (slug) do nothing;

insert into public.delivery_zones (name, fee_fcfa, position) values
  ('Cadjèhoun', 1000, 1),
  ('Fidjrossè', 1000, 2),
  ('Haie Vive', 1000, 3),
  ('Akpakpa', 1500, 4),
  ('Gbégamey', 1500, 5),
  ('Ganhi', 1500, 6)
on conflict (name) do nothing;

insert into public.shop_settings (id, address, opening_hours, phone)
values (true, 'Adresse de la boutique à renseigner, Cotonou', 'Lun-Sam : 10h-19h', '')
on conflict (id) do nothing;

-- Pour créer le premier administrateur, après inscription du compte :
--   update public.profiles set role = 'admin' where id = '<uuid du compte>';
