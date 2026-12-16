"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/guards";
import { createClient } from "@/lib/supabase/server";
import { allow, TOO_MANY_REQUESTS } from "@/lib/security/rate-limit";
import { checkoutSchema, mapOrderError } from "./schemas";

export type CheckoutResult = { error?: string };

export async function createOrder(input: unknown): Promise<CheckoutResult> {
  const parsed = checkoutSchema.safeParse(input);
  if (!parsed.success)
    return { error: parsed.error.issues[0]?.message ?? "Vérifiez le formulaire" };
  const v = parsed.data;

  const user = await requireUser("/commande");
  if (!(await allow("order", user.id))) return { error: TOO_MANY_REQUESTS };
  const supabase = await createClient();

  // Sous-total, frais de livraison et disponibilité sont recalculés en base : le client n'envoie aucun montant.
  const { data, error } = await supabase.rpc("create_order_from_cart", {
    p_method: v.method,
    p_zone_id: v.method === "delivery" ? v.zoneId : null,
    p_contact_name: v.fullName,
    p_contact_phone: v.phone,
    p_address: v.method === "delivery" ? v.address : null,
    p_landmark: v.method === "delivery" ? (v.landmark ?? null) : null,
  });
  if (error || typeof data !== "string") return { error: mapOrderError(error?.message ?? "") };

  redirect(`/paiement/${data}`);
}
