export type OrderStatus =
  "awaiting_payment" | "pending" | "accepted" | "shipping" | "delivered" | "refused" | "cancelled";

export type DeliveryMethod = "pickup" | "delivery";

type Tone = "pending" | "accepted" | "shipping" | "delivered" | "refused";

/** Libellé et couleur du badge, adaptés au mode de réception. */
export function orderBadge(
  status: OrderStatus,
  method: DeliveryMethod,
): { tone: Tone; label: string } {
  switch (status) {
    case "awaiting_payment":
      return { tone: "pending", label: "Paiement en attente" };
    case "pending":
      return { tone: "pending", label: "En attente" };
    case "accepted":
      return { tone: "accepted", label: "Acceptée" };
    case "shipping":
      return { tone: "shipping", label: method === "pickup" ? "Prête à retirer" : "En livraison" };
    case "delivered":
      return { tone: "delivered", label: method === "pickup" ? "Retirée" : "Livrée" };
    case "refused":
      return { tone: "refused", label: "Refusée" };
    case "cancelled":
      return { tone: "refused", label: "Annulée" };
  }
}

export type TimelineStep = { label: string; hint: string; done: boolean };

const RANK: Partial<Record<OrderStatus, number>> = {
  pending: 0,
  accepted: 1,
  shipping: 2,
  delivered: 3,
};

/** Frise de suivi ; null pour une commande refusée ou annulée (pas de progression). */
export function orderTimeline(status: OrderStatus, method: DeliveryMethod): TimelineStep[] | null {
  const rank = RANK[status];
  if (rank === undefined) return null;
  const steps =
    method === "pickup"
      ? [
          ["Commande reçue", "Enregistrée"],
          ["Acceptée", "Préparation"],
          ["Prête à retirer", "En boutique"],
          ["Retirée", "Remise"],
        ]
      : [
          ["Commande reçue", "Enregistrée"],
          ["Acceptée", "Préparation"],
          ["En livraison", "En route"],
          ["Livrée", "Remise"],
        ];
  return steps.map(([label, hint], i) => ({ label, hint, done: i <= rank }));
}

export const PAYMENT_STATUS_LABEL = {
  pending: "En attente",
  paid: "Validé",
  failed: "Échoué",
  refund_pending: "Remboursement en cours",
  refunded: "Remboursé",
} as const;

export type PaymentStatus = keyof typeof PAYMENT_STATUS_LABEL;

export function formatOrderDate(iso: string): string {
  return new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Africa/Porto-Novo",
  }).format(new Date(iso));
}
