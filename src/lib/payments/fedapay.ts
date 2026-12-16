import { z } from "zod";
import { verifySignature } from "./signature";
import {
  InvalidSignatureError,
  type PaymentMethod,
  type PaymentProvider,
  type WebhookEvent,
} from "./types";

const CHANNEL: Record<PaymentMethod, string> = {
  mtn_momo: "mtn_open",
  moov_money: "moov",
};

const EVENT_STATUS: Record<string, WebhookEvent["status"] | undefined> = {
  "transaction.approved": "paid",
  "transaction.declined": "failed",
  "transaction.canceled": "failed",
};

const eventSchema = z.object({
  id: z.union([z.string(), z.number()]).optional(),
  name: z.string(),
  entity: z.object({ id: z.union([z.string(), z.number()]) }),
});

function baseUrl() {
  return process.env.FEDAPAY_ENVIRONMENT === "live"
    ? "https://api.fedapay.com/v1"
    : "https://sandbox-api.fedapay.com/v1";
}

async function call<T>(path: string, body: unknown): Promise<T> {
  const key = process.env.FEDAPAY_SECRET_KEY;
  if (!key) throw new Error("FEDAPAY_SECRET_KEY manquante");
  const res = await fetch(`${baseUrl()}${path}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`FedaPay ${path} : HTTP ${res.status}`);
  return (await res.json()) as T;
}

/**
 * Intégration FedaPay (collecte Mobile Money, Bénin).
 * À valider de bout en bout avec les clés sandbox avant toute mise en production.
 */
export const fedapayProvider: PaymentProvider = {
  name: "fedapay",

  async createCharge(req) {
    const [firstname, ...rest] = req.customerName.trim().split(/\s+/);
    const phone = { number: req.phone, country: "bj" };

    const created = await call<{ "v1/transaction": { id: number } }>("/transactions", {
      description: req.description,
      amount: req.amountFcfa,
      currency: { iso: "XOF" },
      customer: { firstname, lastname: rest.join(" ") || firstname, phone_number: phone },
      custom_metadata: { payment_id: req.paymentId },
    });
    const id = created["v1/transaction"].id;

    const { token } = await call<{ token: string }>(`/transactions/${id}/token`, {});
    await call(`/${CHANNEL[req.method]}`, { token, phone_number: phone });

    return { providerReference: String(id) };
  },

  // L'envoi d'argent FedaPay (remboursement) n'est disponible que sur demande : traitement manuel.
  async refund() {
    return { status: "manual" };
  },

  verifyWebhook(rawBody, headers) {
    const secret = process.env.FEDAPAY_WEBHOOK_SECRET ?? "";
    if (!verifySignature(secret, headers.get("x-fedapay-signature"), rawBody)) {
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
    const status = EVENT_STATUS[parsed.data.name];
    if (!status) return null;
    return {
      eventId: String(parsed.data.id ?? `${parsed.data.name}:${parsed.data.entity.id}`),
      providerReference: String(parsed.data.entity.id),
      status,
    };
  },
};
