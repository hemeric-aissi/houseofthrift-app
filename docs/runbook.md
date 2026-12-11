# Runbook

## Déploiement

- `develop` → préproduction Vercel (automatique après merge de PR).
- `main` → production, uniquement via PR `develop → main` validée.

## Rollback

Vercel → Deployments → promouvoir le déploiement précédent. Pour la base : migration corrective, jamais de modification manuelle.

## Incident

1. Qualifier (paiement, sécurité, indisponibilité) via Sentry et les logs Vercel.
2. Secret exposé : rotation immédiate (Supabase, FedaPay, Vercel), puis prévenir le propriétaire.
3. Documenter la cause et l'action corrective.

## Sauvegardes et restauration

À documenter à l'étape (i) : sauvegardes planifiées Supabase, procédure de restauration testée.
