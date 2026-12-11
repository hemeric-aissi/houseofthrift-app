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

## Workflow Git

- `main` (production) et `develop` (préproduction) sont protégées : Pull Request obligatoire, CI verte.
- Branches de travail depuis `develop` : `feat/…`, `fix/…`, `chore/…`, `docs/…`, `security/…`.
- Commits : Conventional Commits, 72 caractères max (vérifié par commitlint).
- Hooks locaux (Husky) : lint-staged, Gitleaks, commitlint.

## Déploiement

Vercel, intégration Git : `develop` → préproduction, `main` → production. Variables d'environnement à définir dans Vercel (Preview et Production séparés). Voir `docs/runbook.md`.

## Maquettes

Dans `design/`. Tokens et composants : `src/app/globals.css`, `src/components/ui/`.
