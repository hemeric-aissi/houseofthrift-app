-- Le service_role (webhooks, création des paiements côté serveur) contourne la RLS
-- mais a besoin des droits SQL explicites sur les tables et fonctions.

grant usage on schema public to service_role;
grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

alter default privileges in schema public
  grant select, insert, update, delete on tables to service_role;
alter default privileges in schema public
  grant execute on functions to service_role;
