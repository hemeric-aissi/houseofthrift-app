# Runbook

## Environnements et déploiement

- `develop` → préproduction (Vercel Preview, paiement `mock`). `main` → production, uniquement via PR `develop → main` validée.
- Variables d'environnement : Vercel → Project → Settings → Environment Variables, par environnement (voir `.env.example`). Ne jamais les committer.
- Migrations : exécutées à la main dans le SQL Editor Supabase, dans l'ordre (`0001` à `0006`). Toute correction passe par une nouvelle migration, jamais par une modification manuelle.
- Test de préproduction : alias stable `houseofthrift-test.vercel.app` (`vercel alias set <déploiement> houseofthrift-test.vercel.app`). `NEXT_PUBLIC_SITE_URL` doit correspondre, et l'URL doit figurer dans Supabase → Authentication → URL Configuration.

## Mise en production (checklist)

1. Tests de préproduction validés, CI verte sur `develop`.
2. Clés FedaPay sandbox validées de bout en bout (paiement, échec, webhook, remboursement), puis clés live.
3. Variables de production : `PAYMENT_PROVIDER=fedapay`, `FEDAPAY_*`, `NEXT_PUBLIC_SITE_URL`, `SUPABASE_SERVICE_ROLE_KEY`. Jamais `mock`.
4. Webhook FedaPay configuré sur `<site>/api/webhooks/payment`.
5. SMTP dédié configuré dans Supabase, adresse et horaires de la boutique renseignés dans l'admin.
6. PR `develop → main` validée, puis vérifier `/api/health`.

## Rollback

- Application : Vercel → Deployments → promouvoir le déploiement précédent.
- Base : migration corrective ; ne pas supprimer de données de commande ou de paiement.

## Incidents

1. Qualifier : paiement, sécurité ou indisponibilité (logs Vercel ; Sentry une fois activé).
2. Secret exposé : rotation immédiate (Supabase, FedaPay, Vercel), redéploiement, puis prévenir le propriétaire.
3. Documenter la cause et l'action corrective.

### Paiement bloqué ou en échec

- Vérifier le webhook côté FedaPay (livraisons, signature) et la table `payment_events`.
- Un paiement `refund_pending` signale un paiement reçu sur une commande qui ne pouvait plus l'accepter : rembourser puis cliquer « Marquer remboursé ».
- Ne jamais forcer un statut « payé » depuis le navigateur : seul le webhook confirme.

### Réservations qui ne se libèrent pas

Exécuter `select public.release_expired_reservations();` dans le SQL Editor.

### Compte administrateur

- Promouvoir : `update public.profiles set role = 'admin' where id = (select id from auth.users where email = '<e-mail>');`
- Retirer : `role = 'customer'`.

### Blocage par limitation de débit

Les compteurs expirent seuls (fenêtres de 1 min à 1 h). En urgence : `delete from public.rate_limits;`

## Sauvegardes et restauration

- À vérifier selon le plan Supabase : les sauvegardes quotidiennes automatiques dépendent du plan (le plan gratuit n'offre pas de restauration à la demande).
- En complément, export régulier : `pg_dump` avec la chaîne de connexion de la base (Supabase → Project Settings → Database), stocké hors dépôt et chiffré.
- Les photos du bucket `product-images` ne sont pas incluses dans le dump : prévoir un export séparé.
- Restauration : créer un projet Supabase vide, rejouer les migrations `0001` à `0006`, restaurer les données du dump, puis mettre à jour les variables d'environnement. **Tester cette procédure avant la mise en production.**
