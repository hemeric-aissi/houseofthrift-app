/** Traduit les erreurs de reserve_product en messages clients, sans exposer le détail SQL. */
export function mapReserveError(message: string): string {
  if (message.includes("Article vendu")) return "Cette pièce vient d'être vendue";
  if (message.includes("déjà réservé")) {
    return "Cette pièce est réservée par un autre client pour quelques minutes";
  }
  if (message.includes("introuvable")) return "Article introuvable";
  if (message.includes("Connexion requise")) return "Connectez-vous pour ajouter au panier";
  return "Impossible d'ajouter au panier, réessayez";
}
