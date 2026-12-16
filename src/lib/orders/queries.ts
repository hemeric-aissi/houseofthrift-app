import { notFound } from "next/navigation";
import { publicImageUrl } from "@/lib/catalogue/queries";
import { orderReference } from "@/lib/payments/queries";
import { createClient } from "@/lib/supabase/server";
import type { DeliveryMethod, OrderStatus, PaymentStatus } from "./status";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type OrderSummary = {
  id: string;
  reference: string;
  status: OrderStatus;
  method: DeliveryMethod;
  totalFcfa: number;
  createdAt: string;
};

/** Commandes du client connecté (RLS) ; les commandes jamais payées n'apparaissent pas. */
export async function getMyOrders(): Promise<OrderSummary[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("orders")
    .select("id, status, delivery_method, total_fcfa, created_at")
    .neq("status", "awaiting_payment")
    .order("created_at", { ascending: false })
    .limit(100);
  return (data ?? []).map((o) => ({
    id: o.id,
    reference: orderReference(o.id),
    status: o.status as OrderStatus,
    method: o.delivery_method as DeliveryMethod,
    totalFcfa: o.total_fcfa,
    createdAt: o.created_at,
  }));
}

export async function getMyOrder(orderId: string) {
  if (!UUID.test(orderId)) notFound();
  const supabase = await createClient();

  const { data: order } = await supabase
    .from("orders")
    .select(
      "id, status, delivery_method, delivery_zone_name, delivery_address, delivery_landmark, refusal_reason, total_fcfa, created_at",
    )
    .eq("id", orderId)
    .maybeSingle();
  if (!order) notFound();

  const [{ data: items }, { data: payments }] = await Promise.all([
    supabase
      .from("order_items")
      .select("product_id, name, size, price_fcfa")
      .eq("order_id", orderId),
    supabase
      .from("payments")
      .select("status")
      .eq("order_id", orderId)
      .order("created_at", { ascending: false })
      .limit(1),
  ]);

  const productIds = (items ?? []).map((i) => i.product_id).filter((id): id is string => !!id);
  const { data: images } = productIds.length
    ? await supabase
        .from("product_images")
        .select("product_id, path, position")
        .in("product_id", productIds)
        .order("position")
    : { data: [] };
  const firstImage = new Map<string, string>();
  for (const img of images ?? []) {
    if (!firstImage.has(img.product_id)) firstImage.set(img.product_id, publicImageUrl(img.path));
  }

  return {
    order: {
      ...order,
      status: order.status as OrderStatus,
      delivery_method: order.delivery_method as DeliveryMethod,
    },
    reference: orderReference(order.id),
    items: (items ?? []).map((i) => ({
      name: i.name,
      size: i.size,
      priceFcfa: i.price_fcfa,
      imageUrl: i.product_id ? (firstImage.get(i.product_id) ?? null) : null,
    })),
    paymentStatus: (payments?.[0]?.status ?? null) as PaymentStatus | null,
  };
}

/** Dernière adresse de livraison utilisée par le client (aucune adresse n'est stockée dans le profil). */
export async function getLastAddress() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("orders")
    .select("delivery_zone_name, delivery_address, contact_name, contact_phone")
    .eq("delivery_method", "delivery")
    .not("delivery_address", "is", null)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!data) return null;
  return {
    name: data.contact_name,
    phone: data.contact_phone,
    line: [data.delivery_address, data.delivery_zone_name, "Cotonou, Bénin"]
      .filter(Boolean)
      .join(", "),
  };
}
