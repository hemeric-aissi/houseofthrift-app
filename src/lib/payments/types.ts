export type PaymentMethod = "mtn_momo" | "moov_money";

export type ChargeRequest = {
  paymentId: string;
  amountFcfa: number;
  method: PaymentMethod;
  /** Numéro normalisé, chiffres uniquement, avec indicatif (229…). */
  phone: string;
  description: string;
  customerName: string;
};

export type WebhookEvent = {
  eventId: string;
  providerReference: string;
  status: "paid" | "failed";
};

export class InvalidSignatureError extends Error {
  constructor() {
    super("Signature de webhook invalide");
  }
}

/** Interface à implémenter pour chaque agrégateur de paiement. */
export interface PaymentProvider {
  readonly name: string;
  /** Envoie la demande de paiement au client ; retourne la référence côté agrégateur. */
  createCharge(req: ChargeRequest): Promise<{ providerReference: string }>;
  /**
   * Vérifie la signature puis extrait l'évènement.
   * Lève InvalidSignatureError si la signature est invalide ; retourne null pour un évènement ignoré.
   */
  verifyWebhook(rawBody: string, headers: Headers): WebhookEvent | null;
  /** Rembourse un paiement encaissé. manual : à effectuer hors de l'application (puis à marquer remboursé). */
  refund(req: {
    providerReference: string;
    amountFcfa: number;
  }): Promise<{ status: "refunded" | "manual" }>;
}
