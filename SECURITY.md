# Politique de sécurité

## Signaler une vulnérabilité

Ne créez **pas** d'issue publique. Écrivez en privé au propriétaire du dépôt (GitHub : « Report a vulnerability » dans l'onglet Security). Réponse sous 72 h.

## Principes

- Aucun secret dans le dépôt : variables d'environnement, GitHub Secrets, variables Vercel.
- Prix, frais de livraison et stock recalculés côté serveur uniquement.
- Row Level Security activé sur toutes les tables Supabase, testé automatiquement.
- Webhooks de paiement : signature vérifiée, idempotence, journalisation.
- Aucune donnée de carte ni de compte Mobile Money stockée au-delà du strict nécessaire.

## Secret divulgué

1. Révoquer / faire tourner immédiatement la clé concernée.
2. Prévenir le propriétaire du dépôt.
3. Nettoyer l'historique si nécessaire et documenter l'incident (`docs/runbook.md`).

## Contrôles automatisés

Gitleaks (local + CI), `npm audit`, Dependabot, `eslint-plugin-security` (analyse statique dans le lint). CodeQL et dependency-review sont d�sactiv�s : ils exigent GitHub Advanced Security sur d�p�t priv� (� r�activer si le d�p�t devient public ou si GHAS est souscrit).
