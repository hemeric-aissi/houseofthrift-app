# Architecture

## Vue d'ensemble

```
Navigateur (mobile-first, admin desktop)
        │
Next.js App Router sur Vercel ── Server Actions / Route Handlers (Zod, rate limiting)
        │                                   │
        │ clé anon + cookie de session      │ clé service_role (serveur uniquement)
        ▼                                   ▼
Supabase : Auth · PostgreSQL (RLS) · Storage        FedaPay / mock ──► POST /api/webhooks/payment
```

- **Front** : Next.js (App Router), TypeScript, Tailwind. Site client mobile-first (390 px), admin desktop (1440 px) avec navigation horizontale sur téléphone.
- **Données** : Supabase PostgreSQL, RLS sur toutes les tables. Le navigateur n'a que la clé anon : la RLS limite chaque client à ses données, et l'admin (rôle relu en base) gère le catalogue, les commandes et les zones.
- **Images** : bucket public `product-images` (écriture admin uniquement), photos compressées côté client (4:5, WebP), servies par `next/image`.

## Routes

| Zone     | Routes                                                                                                       |
| -------- | ------------------------------------------------------------------------------------------------------------ |
| Boutique | `/`, `/boutique`, `/article/[id]`, `/panier`, `/commande`                                                    |
| Paiement | `/paiement/[orderId]`, `/paiement/[orderId]/attente`, `/paiement/[orderId]/echec`, `/confirmation/[orderId]` |
| Compte   | `/connexion`, `/compte`, `/compte/commandes`, `/compte/commandes/[orderId]`                                  |
| Admin    | `/admin/connexion`, `/admin`, `/admin/commandes`, `/admin/articles`, `/admin/clients`, `/admin/parametres`   |
| API      | `/api/webhooks/payment`, `/api/health`                                                                       |

## Modèle de données

Tables : `profiles`, `categories`, `products`, `product_images`, `carts`, `cart_items` (`reserved_until`), `delivery_zones`, `shop_settings`, `orders`, `order_items`, `order_status_history`, `payments`, `payment_events`, `audit_logs`, `rate_limits`. Prix en entiers (FCFA), statuts en enums.

Les opérations critiques sont des fonctions SQL transactionnelles (`SECURITY DEFINER`) : le serveur ne fait pas confiance au navigateur pour les prix, les frais ou le stock.

| Fonction                                        | Rôle                                             |
| ----------------------------------------------- | ------------------------------------------------ |
| `reserve_product`                               | Verrou sur la pièce unique, réservation 15 min   |
| `release_expired_reservations`                  | Libère les réservations expirées                 |
| `create_order_from_cart`                        | Recalcule sous-total, livraison et total en base |
| `mark_payment_paid` / `mark_payment_failed`     | Appelées par le webhook, idempotentes            |
| `admin_set_order_status` / `admin_refuse_order` | Transitions de statut, refus + remise en stock   |
| `rate_limit_hit`                                | Compteur de limitation de débit                  |

## Paiement

- Interface `PaymentProvider` (`src/lib/payments/types.ts`) : `createCharge`, `verifyWebhook`, `refund`. Implémentations : `fedapay` et `mock`.
- La confirmation repose **uniquement** sur le webhook : signature HMAC vérifiée, rejeu limité, idempotence par `payment_events`. Le navigateur ne fait que relire l'état en base.
- Remboursement : manuel pour FedaPay (bouton « Marquer remboursé »), instantané en mock.
- Le mode `mock` est refusé quand `VERCEL_ENV=production`.

## Sécurité

- En-têtes de sécurité dans `next.config.ts`, validation Zod côté serveur, secrets uniquement en variables d'environnement.
- Rôle admin relu en base à chaque requête (`requireAdmin`).
- Limitation de débit en base (voir README), clés hachées.
- Journal d'audit (`audit_logs`), CI : lint, types, tests, build, npm audit, Gitleaks, CodeQL, revue des dépendances.

## Environnements

| Environnement                  | Branche            | Paiement              |
| ------------------------------ | ------------------ | --------------------- |
| Local                          | n'importe laquelle | `mock`                |
| Préproduction (Vercel Preview) | `develop`          | `mock`                |
| Production (Vercel)            | `main`             | `fedapay` obligatoire |

## Design system

Tokens Tailwind dans `src/app/globals.css`, composants dans `src/components/ui/` (boutons, champs, cartes produit, badges, en-tête, navigation basse).
