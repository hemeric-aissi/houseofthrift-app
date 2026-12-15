-- Articles de démonstration (sans photo). À n'utiliser qu'en développement.
-- Les vraies pièces et leurs photos se créent depuis l'admin.

insert into public.products (name, description, price_fcfa, size, condition, category_id)
select v.name, v.description, v.price, v.size, v.cond::public.product_condition, c.id
from (values
  ('Veste en jean', 'Denim indigo, coupe droite et trois poches plaquées. Les surpiqûres contrastées lui donnent du caractère.', 12000, 'M', 'tres_bon', 'vestes'),
  ('Chemise rayée', 'Chemise légère à fines rayures, col classique.', 6500, 'L', 'bon', 'hauts'),
  ('Robe fleurie', 'Robe longue en viscose, motif fleuri.', 9000, 'M', 'bon', 'robes'),
  ('Pantalon lin', 'Pantalon ample en lin beige.', 15500, 'L', 'tres_bon', 'pantalons')
) as v(name, description, price, size, cond, cat)
join public.categories c on c.slug = v.cat
where not exists (select 1 from public.products p where p.name = v.name);

update public.products set status = 'sold', stock = 0 where name = 'Chemise rayée';
