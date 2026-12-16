import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import type { WebhookEvent } from "./types";

export type EventOutcome = "paid" | "needs_refund" | "failed" | "unknown_payment";

/**
 * Applique un évènement déjà authentifié. Idempotent : mark_payment_paid / mark_payment_failed
 * ne changent rien au second appel, et l'évènement est enregistré une seule fois (provider, event_id).
 */
export async function applyPaymentEvent(provider: string, ev: WebhookEvent): Promise<EventOutcome> {
  const admin = createAdminClient();

  const { data: payment, error: findError } = await admin
    .from("payments")
    .select("id")
    .eq("provider", provider)
    .eq("provider_reference", ev.providerReference)
    .maybeSingle();
  if (findError) throw new Error("Lecture du paiement impossible");
  if (!payment) return "unknown_payment";

  let outcome: EventOutcome;
  if (ev.status === "paid") {
    const { data, error } = await admin.rpc("mark_payment_paid", { p_payment_id: payment.id });
    if (error) throw new Error("mark_payment_paid a échoué");
    outcome = data === "needs_refund" ? "needs_refund" : "paid";
  } else {
    const { error } = await admin.rpc("mark_payment_failed", { p_payment_id: payment.id });
    if (error) throw new Error("mark_payment_failed a échoué");
    outcome = "failed";
  }

  await admin.from("payment_events").upsert(
    {
      provider,
      event_id: ev.eventId,
      payload: { reference: ev.providerReference, status: ev.status },
    },
    { onConflict: "provider,event_id", ignoreDuplicates: true },
  );
  return outcome;
}
