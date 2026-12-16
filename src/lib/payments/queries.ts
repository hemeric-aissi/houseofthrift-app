import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { PaymentMethod } from "./types";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Commande du client connecté (RLS), ses articles et son dernier paiement. */
export async function getOrderWithPayment(orderId: string) {
  if (!UUID.test(orderId)) notFound();
  const supabase = await createClient();

  const { data: order } = await supabase
    .from("orders")
    .select(
      "id, status, delivery_method, delivery_zone_name, delivery_address, contact_phone, subtotal_fcfa, delivery_fee_fcfa, total_fcfa",
    )
    .eq("id", orderId)
    .maybeSingle();
  if (!order) notFound();

  const [{ data: items }, { data: payments }] = await Promise.all([
    supabase.from("order_items").select("name, size, price_fcfa").eq("order_id", orderId),
    supabase
      .from("payments")
      .select("id, method, status, expires_at, phone_last4")
      .eq("order_id", orderId)
      .order("created_at", { ascending: false })
      .limit(1),
  ]);

  const latest = payments?.[0] ?? null;
  const payment = latest && {
    ...latest,
    method: latest.method as PaymentMethod,
    // En attente mais délai de 2 minutes dépassé : traité comme un échec côté affichage.
    live: latest.status === "pending" && new Date(latest.expires_at).getTime() > Date.now(),
  };

  return { order, items: items ?? [], payment };
}

/** Référence lisible dérivée de l'identifiant, ex. HOT-3F9A2C. */
export function orderReference(orderId: string): string {
  return `HOT-${orderId.replaceAll("-", "").slice(0, 6).toUpperCase()}`;
}
