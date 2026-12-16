import { z } from "zod";
import { signPayload, verifySignature } from "./signature";
import { InvalidSignatureError, type PaymentProvider, type WebhookEvent } from "./types";

export const MOCK_SIGNATURE_HEADER = "x-mock-signature";

const eventSchema = z.object({
  id: z.string().min(1),
  reference: z.string().min(1),
  status: z.enum(["paid", "failed"]),
});

function secret(): string {
  const s = process.env.PAYMENT_MOCK_SECRET;
  if (!s) throw new Error("PAYMENT_MOCK_SECRET manquante");
  return s;
}

/** Fournisseur de démonstration : aucun débit réel. Les évènements sont signés comme de vrais webhooks. */
export const mockProvider: PaymentProvider = {
  name: "mock",

  async createCharge({ paymentId }) {
    return { providerReference: `mock_${paymentId}` };
  },

  async refund() {
    return { status: "refunded" };
  },

  verifyWebhook(rawBody, headers) {
    if (!verifySignature(secret(), headers.get(MOCK_SIGNATURE_HEADER), rawBody)) {
      throw new InvalidSignatureError();
    }
    let json: unknown;
    try {
      json = JSON.parse(rawBody);
    } catch {
      return null;
    }
    const parsed = eventSchema.safeParse(json);
    if (!parsed.success) return null;
    return {
      eventId: parsed.data.id,
      providerReference: parsed.data.reference,
      status: parsed.data.status,
    } satisfies WebhookEvent;
  },
};

/** Construit un évènement signé (utilisé uniquement par le bouton « Simuler »). */
export function buildSignedMockEvent(reference: string, status: "paid" | "failed") {
  const body = JSON.stringify({ id: crypto.randomUUID(), reference, status });
  const headers = new Headers({
    [MOCK_SIGNATURE_HEADER]: signPayload(secret(), Math.floor(Date.now() / 1000), body),
  });
  return { body, headers };
}
