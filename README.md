# House of Thrift

Friperie en ligne basée à Cotonou (Bénin). Pièces uniques, paiement Mobile Money (MTN MoMo, Moov Money via FedaPay).

Stack : Next.js (App Router) · TypeScript · Tailwind CSS · Supabase (PostgreSQL, Auth, Storage, RLS) · Zod · React Hook Form · Vercel.

## Installation

Prérequis : Node.js ≥ 24, npm.

```bash
npm install
cp .env.example .env.local   # puis renseigner les valeurs
npm run dev                  # http://localhost:3000
```

## Scripts

| Commande               | Rôle                        |
| ---------------------- | --------------------------- |
| `npm run dev`          | Serveur de développement    |
| `npm run build`        | Build de production         |
| `npm run lint`         | ESLint                      |
| `npm run format:check` | Prettier (vérification)     |
| `npm run typecheck`    | `tsc --noEmit`              |
| `npm test`             | Tests (Vitest)              |
| `npm run audit:ci`     | `npm audit` (niveau `high`) |

## Variables d'environnement

Voir `.env.example`. Les variables `NEXT_PUBLIC_*` sont publiques ; toutes les autres sont strictement serveur (clé service Supabase, clés FedaPay, secret de webhook). Ne jamais les committer.

## Base de données et authentification (Supabase)

1. Créer un projet Supabase et renseigner `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` et `NEXT_PUBLIC_SITE_URL` dans `.env.local`.
2. Dans le SQL Editor, exécuter dans l'ordre `supabase/migrations/0001` à `0006`, puis `supabase/seed.sql`. En développement, `supabase/seed_demo.sql` ajoute 4 articles de démonstration (sans photo) pour tester la boutique.
3. Vérifier l'isolation des données : exécuter `supabase/tests/rls.sql`. Le résultat attendu est l'erreur volontaire `RLS OK : N vérifications` (elle annule les écritures de test).
4. Authentication > URL Configuration : Site URL = `NEXT_PUBLIC_SITE_URL`, et ajouter `<site>/auth/confirm` aux Redirect URLs. Activer la confirmation d'e-mail.
5. Créer le premier administrateur après son inscription : `update public.profiles set role = 'admin' where id = (select id from auth.users where email = '<e-mail>');`

Le SMTP intégré de Supabase est limité en volume : configurer un SMTP dédié avant la production. Google OAuth s'active avec `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED=true` après configuration du fournisseur dans Supabase.

## Limitation de débit

Fenêtre fixe stockée en base (`rate_limits` + fonction `rate_limit_hit`, migration `0006`, réservée au `service_role`). Les clés sont des empreintes SHA-256 : aucune IP ni e-mail en clair. Règles dans `src/lib/security/rate-limit.ts` : connexion (10 / 10 min par IP, 5 / 10 min par e-mail), connexion admin (5 / 10 min), inscription (5 / h par IP), panier (30 / min), commande et paiement (10 / 10 min par utilisateur), webhook (300 / min par IP, réponse 429). En cas d'erreur de la base, la requête passe (disponibilité) et l'erreur est journalisée.

## Paiement Mobile Money

- Interface `PaymentProvider` (`src/lib/payments/types.ts`) : `createCharge` et `verifyWebhook`. Fournisseurs : `mock` (démo, aucun débit) et `fedapay`.
- Choix via `PAYMENT_PROVIDER=mock|fedapay`. Le mode `mock` est refusé sur Vercel en production.
- La confirmation repose **uniquement** sur le webhook `POST /api/webhooks/payment` : signature HMAC vérifiée (rejeu limité à 5 min), traitement idempotent (`mark_payment_paid` / `mark_payment_failed` + table `payment_events`). Le navigateur ne fait que relire l'état en base.
- Le montant est toujours lu depuis la commande en base, jamais depuis le navigateur.
- Variables : `SUPABASE_SERVICE_ROLE_KEY` (obligatoire, serveur), `PAYMENT_MOCK_SECRET` (mode démo), `FEDAPAY_SECRET_KEY`, `FEDAPAY_WEBHOOK_SECRET`, `FEDAPAY_ENVIRONMENT` (`sandbox` ou `live`).
- En mode `mock`, les boutons « Simuler la validation / un échec » émettent un évènement signé qui suit le même chemin qu'un vrai webhook.
- FedaPay : intégration à valider de bout en bout avec les clés sandbox avant tout paiement réel. Déclarer l'URL `https://<domaine>/api/webhooks/payment` dans le tableau de bord FedaPay.

## Workflow Git

- `main` (production) et `develop` (préproduction) sont protégées : Pull Request obligatoire, CI verte.
- Branches de travail depuis `develop` : `feat/…`, `fix/…`, `chore/…`, `docs/…`, `security/…`.
- Commits : Conventional Commits, 72 caractères max (vérifié par commitlint).
- Hooks locaux (Husky) : lint-staged, Gitleaks, commitlint.

## Déploiement

Vercel, intégration Git : `develop` → préproduction, `main` → production. Variables d'environnement à définir dans Vercel (Preview et Production séparés). Voir `docs/runbook.md`.

## Maquettes

Dans `design/`. Tokens et composants : `src/app/globals.css`, `src/components/ui/`.

## Espace client

- `/compte` : profil, acc�s aux commandes et panneau des adresses (derni�re adresse de livraison utilis�e).
- `/compte/commandes` et `/compte/commandes/[id]` : historique, d�tail et frise de suivi (retrait : Pr�te � retirer / Retir�e ; livraison : En livraison / Livr�e).
- Les commandes jamais pay�es (`awaiting_payment`) sont masqu�es de l'historique.

## Admin : commandes

Liste par onglets (/admin/commandes?statut=), d�tail, boutons Accepter / �tape suivante, Refuser (motif obligatoire, remise en stock, remboursement). Avec FedaPay le remboursement est manuel : bouton � Marquer rembours� � apr�s envoi. Le mode mock rembourse instantan�ment.

## Admin : articles

Liste (/admin/articles), ajout (/admin/articles/nouveau) et modification. Les photos sont recadr�es en 4:5, compress�es en WebP dans le navigateur puis envoy�es dans le bucket product-images (�criture r�serv�e aux admins). Le stock et le statut ne sont jamais modifi�s depuis le formulaire : ils suivent le panier et les commandes.

## Admin : clients et param�tres

- /admin/clients : liste des clients (commandes, total d�pens�) et historique par client.
- /admin/parametres : zones de livraison de Cotonou (ajout, modification, d�sactivation, suppression), adresse, horaires et t�l�phone de la boutique, repris au paiement et pour le retrait. Les commandes pass�es conservent le nom et le tarif de leur zone.
