"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth/guards";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { allow, TOO_MANY_REQUESTS } from "@/lib/security/rate-limit";
import { getPaymentProvider } from "./index";
import { applyPaymentEvent } from "./events";
import { buildSignedMockEvent } from "./mock";
import { normalizeMomoPhone, paymentSchema, PAYMENT_WINDOW_SECONDS } from "./schemas";

export type PaymentResult = { error?: string };

const uuid = z.string().uuid();

export async function startPayment(orderId: string, input: unknown): Promise<PaymentResult> {
  if (!uuid.safeParse(orderId).success) return { error: "Commande introuvable" };
  const parsed = paymentSchema.safeParse(input);
  if (!parsed.success)
    return { error: parsed.error.issues[0]?.message ?? "Vérifiez le formulaire" };

  const user = await requireUser(`/paiement/${orderId}`);
  if (!(await allow("payment", user.id))) return { error: TOO_MANY_REQUESTS };
  const supabase = await createClient();

  // Le montant vient de la commande en base (RLS : uniquement les commandes du client), jamais du navigateur.
  const { data: order } = await supabase
    .from("orders")
    .select("id, status, total_fcfa, contact_name")
    .eq("id", orderId)
    .maybeSingle();
  if (!order || order.status !== "awaiting_payment") {
    return { error: "Cette commande ne peut plus être payée" };
  }

  // La réservation doit toujours couvrir toutes les pièces de la commande.
  const [{ data: items }, { data: reserved }] = await Promise.all([
    supabase.from("order_items").select("product_id").eq("order_id", orderId),
    supabase.from("cart_items").select("product_id").gt("reserved_until", new Date().toISOString()),
  ]);
  const held = new Set((reserved ?? []).map((r) => r.product_id));
  if (!items?.length || items.some((i) => !i.product_id || !held.has(i.product_id))) {
    return { error: "Votre réservation a expiré. Revenez au panier." };
  }

  const provider = getPaymentProvider();
  const admin = createAdminClient();
  const phone = normalizeMomoPhone(parsed.data.phone);

  await admin
    .from("payments")
    .update({ status: "failed" })
    .eq("order_id", orderId)
    .eq("status", "pending");

  const { data: payment, error } = await admin
    .from("payments")
    .insert({
      order_id: orderId,
      provider: provider.name,
      method: parsed.data.method,
      amount_fcfa: order.total_fcfa,
      phone_last4: phone.slice(-4),
      expires_at: new Date(Date.now() + PAYMENT_WINDOW_SECONDS * 1000).toISOString(),
    })
    .select("id")
    .single();
  if (error || !payment) return { error: "Impossible de lancer le paiement, réessayez" };

  try {
    const { providerReference } = await provider.createCharge({
      paymentId: payment.id,
      amountFcfa: order.total_fcfa,
      method: parsed.data.method,
      phone,
      description: `Commande House of Thrift`,
      customerName: order.contact_name,
    });
    await admin
      .from("payments")
      .update({ provider_reference: providerReference })
      .eq("id", payment.id);
  } catch (e) {
    console.error("[paiement] création de la demande échouée", e instanceof Error ? e.message : "");
    await admin.rpc("mark_payment_failed", { p_payment_id: payment.id });
    return { error: "L'opérateur est injoignable. Réessayez dans un instant." };
  }

  redirect(`/paiement/${orderId}/attente`);
}

/** Mode démo uniquement : émet un évènement signé qui suit le même chemin qu'un vrai webhook. */
export async function simulatePayment(paymentId: string, outcome: "paid" | "failed") {
  const provider = getPaymentProvider();
  if (provider.name !== "mock" || !uuid.safeParse(paymentId).success) return;

  await requireUser("/compte");
  const supabase = await createClient();
  const { data: payment } = await supabase
    .from("payments")
    .select("provider_reference, order_id")
    .eq("id", paymentId)
    .maybeSingle();
  if (!payment?.provider_reference) return;

  const { body, headers } = buildSignedMockEvent(payment.provider_reference, outcome);
  const event = provider.verifyWebhook(body, headers);
  if (event) await applyPaymentEvent(provider.name, event);

  redirect(
    outcome === "paid"
      ? `/confirmation/${payment.order_id}`
      : `/paiement/${payment.order_id}/echec`,
  );
}
