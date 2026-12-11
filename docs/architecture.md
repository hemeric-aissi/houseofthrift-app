# Architecture

> Document vivant, complété à chaque étape.

- **Front** : Next.js App Router, mobile-first (390 px) pour le site, desktop (1440 px) pour `/admin`.
- **Données** : Supabase PostgreSQL, RLS sur toutes les tables ; les opérations critiques (réservation, création de commande, paiement, refus) passent par des fonctions SQL `SECURITY DEFINER` transactionnelles.
- **Paiement** : interface `PaymentProvider` (`src/lib/payment`) avec implémentation FedaPay et mock de test. La confirmation repose uniquement sur le webhook signé.
- **Sécurité** : en-têtes dans `next.config.ts`, validation Zod serveur, rate limiting, journal d'audit.
- **Design system** : tokens Tailwind dans `src/app/globals.css`, composants dans `src/components/ui/`.
