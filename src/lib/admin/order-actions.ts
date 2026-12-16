"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/guards";
import { getPaymentProvider } from "@/lib/payments";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export type AdminActionResult = { error?: string; notice?: string };

const uuid = z.string().uuid();
const reasonSchema = z
  .string()
  .trim()
  .min(3, "Indiquez un motif (3 caractères minimum)")
  .max(500, "Motif trop long (500 caractères maximum)");

function refresh(orderId: string) {
  revalidatePath("/admin");
  revalidatePath("/admin/commandes");
  revalidatePath(`/admin/commandes/${orderId}`);
}

// Les transitions sont validées en base (admin_set_order_status) : le navigateur ne décide de rien.
export async function advanceOrder(
  orderId: string,
  next: "accepted" | "shipping" | "delivered",
): Promise<AdminActionResult> {
  if (!uuid.safeParse(orderId).success) return { error: "Commande introuvable" };
  if (!["accepted", "shipping", "delivered"].includes(next)) return { error: "Action invalide" };
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_set_order_status", {
    p_order_id: orderId,
    p_status: next,
  });
  if (error) return { error: "Impossible de mettre à jour la commande" };
  refresh(orderId);
  return {};
}

export async function refuseOrder(orderId: string, reason: unknown): Promise<AdminActionResult> {
  if (!uuid.safeParse(orderId).success) return { error: "Commande introuvable" };
  const parsed = reasonSchema.safeParse(reason);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Motif invalide" };
  await requireAdmin();

  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_refuse_order", {
    p_order_id: orderId,
    p_reason: parsed.data,
  });
  if (error) return { error: "Impossible de refuser la commande" };

  // Remboursement : le paiement est passé en refund_pending par la base.
  const admin = createAdminClient();
  const { data: payment } = await admin
    .from("payments")
    .select("id, amount_fcfa, provider_reference")
    .eq("order_id", orderId)
    .eq("status", "refund_pending")
    .maybeSingle();

  let notice: string | undefined;
  if (payment?.provider_reference) {
    try {
      const result = await getPaymentProvider().refund({
        providerReference: payment.provider_reference,
        amountFcfa: payment.amount_fcfa,
      });
      if (result.status === "refunded") {
        await admin.from("payments").update({ status: "refunded" }).eq("id", payment.id);
      } else {
        notice = "Remboursement à effectuer manuellement auprès de l’opérateur.";
      }
    } catch {
      console.error("[admin] remboursement automatique échoué");
      notice = "Remboursement automatique impossible : à effectuer manuellement.";
    }
  }
  refresh(orderId);
  return { notice };
}

export async function markRefunded(orderId: string): Promise<AdminActionResult> {
  if (!uuid.safeParse(orderId).success) return { error: "Commande introuvable" };
  const user = await requireAdmin();
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("payments")
    .update({ status: "refunded" })
    .eq("order_id", orderId)
    .eq("status", "refund_pending")
    .select("id");
  if (error || !data?.length) return { error: "Aucun remboursement en attente" };
  await admin.from("audit_logs").insert({
    actor_id: user.id,
    action: "payment.refunded",
    entity: "order",
    entity_id: orderId,
    details: {},
  });
  refresh(orderId);
  return {};
}
