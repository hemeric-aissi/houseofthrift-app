import { orderReference } from "@/lib/payments/queries";
import { METHOD_LABEL } from "@/lib/payments/schemas";
import { notFound } from "next/navigation";
import { publicImageUrl } from "@/lib/catalogue/queries";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { DeliveryMethod, OrderStatus } from "@/lib/orders/status";

export type AdminOrderRow = {
  id: string;
  reference: string;
  customer: string;
  createdAt: string;
  totalFcfa: number;
  paymentLabel: string;
  status: OrderStatus;
  method: DeliveryMethod;
};

type RawOrder = {
  id: string;
  status: string;
  delivery_method: string;
  contact_name: string;
  total_fcfa: number;
  created_at: string;
  payments: { method: string; created_at: string }[] | null;
};

export const ORDER_ROW_SELECT =
  "id, status, delivery_method, contact_name, total_fcfa, created_at, payments(method, created_at)";

export function toOrderRow(o: RawOrder): AdminOrderRow {
  const latest = [...(o.payments ?? [])].sort((a, b) =>
    b.created_at.localeCompare(a.created_at),
  )[0];
  return {
    id: o.id,
    reference: orderReference(o.id),
    customer: o.contact_name,
    createdAt: o.created_at,
    totalFcfa: o.total_fcfa,
    paymentLabel: latest ? (METHOD_LABEL[latest.method as keyof typeof METHOD_LABEL] ?? "—") : "—",
    status: o.status as OrderStatus,
    method: o.delivery_method as DeliveryMethod,
  };
}

/** Début de la journée à Cotonou (UTC+1, sans heure d'été) exprimé en UTC. */
function startOfTodayCotonou(): string {
  const now = new Date(Date.now() + 3600_000);
  now.setUTCHours(0, 0, 0, 0);
  return new Date(now.getTime() - 3600_000).toISOString();
}

export async function getDashboard() {
  const supabase = await createClient();
  const [toProcess, paidToday, inStock, sold, recent] = await Promise.all([
    supabase.from("orders").select("id", { count: "exact", head: true }).eq("status", "pending"),
    supabase
      .from("payments")
      .select("amount_fcfa")
      .eq("status", "paid")
      .gte("paid_at", startOfTodayCotonou()),
    supabase
      .from("products")
      .select("id", { count: "exact", head: true })
      .eq("status", "available"),
    supabase.from("products").select("id", { count: "exact", head: true }).eq("status", "sold"),
    supabase
      .from("orders")
      .select(ORDER_ROW_SELECT)
      .neq("status", "awaiting_payment")
      .order("created_at", { ascending: false })
      .limit(5),
  ]);

  return {
    toProcess: toProcess.count ?? 0,
    revenueTodayFcfa: (paidToday.data ?? []).reduce((sum, p) => sum + p.amount_fcfa, 0),
    inStock: inStock.count ?? 0,
    sold: sold.count ?? 0,
    recent: ((recent.data ?? []) as unknown as RawOrder[]).map(toOrderRow),
  };
}

export const ORDER_TABS = {
  "a-traiter": { label: "À traiter", statuses: ["pending"] },
  acceptees: { label: "Acceptées", statuses: ["accepted"] },
  "en-livraison": { label: "En livraison", statuses: ["shipping"] },
  livrees: { label: "Livrées", statuses: ["delivered"] },
  refusees: { label: "Refusées", statuses: ["refused", "cancelled"] },
} as const;
export type OrderTab = keyof typeof ORDER_TABS;

export function parseTab(value: string | undefined): OrderTab {
  return value && value in ORDER_TABS ? (value as OrderTab) : "a-traiter";
}

export async function getAdminOrders(tab: OrderTab): Promise<AdminOrderRow[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("orders")
    .select(ORDER_ROW_SELECT)
    .in("status", [...ORDER_TABS[tab].statuses])
    .order("created_at", { ascending: false })
    .limit(200);
  return ((data ?? []) as unknown as RawOrder[]).map(toOrderRow);
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function getAdminOrder(orderId: string) {
  if (!UUID.test(orderId)) notFound();
  const supabase = await createClient();
  const { data: order } = await supabase
    .from("orders")
    .select(
      "id, user_id, status, delivery_method, delivery_zone_name, delivery_address, delivery_landmark, contact_name, contact_phone, subtotal_fcfa, delivery_fee_fcfa, total_fcfa, refusal_reason, created_at",
    )
    .eq("id", orderId)
    .maybeSingle();
  if (!order) notFound();

  const [{ data: items }, { data: payments }, { data: history }, { data: shop }] =
    await Promise.all([
      supabase
        .from("order_items")
        .select("product_id, name, size, price_fcfa")
        .eq("order_id", orderId),
      supabase
        .from("payments")
        .select("method, status, created_at")
        .eq("order_id", orderId)
        .order("created_at", { ascending: false })
        .limit(1),
      supabase
        .from("order_status_history")
        .select("status, note, created_at")
        .eq("order_id", orderId)
        .order("created_at", { ascending: false }),
      supabase.from("shop_settings").select("address").maybeSingle(),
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

  const { data: authUser } = await createAdminClient().auth.admin.getUserById(order.user_id);

  return {
    order,
    reference: orderReference(order.id),
    email: authUser.user?.email ?? "",
    shopAddress: shop?.address ?? "",
    payment: payments?.[0] ?? null,
    history: history ?? [],
    items: (items ?? []).map((i) => ({
      name: i.name,
      size: i.size,
      priceFcfa: i.price_fcfa,
      imageUrl: i.product_id ? (firstImage.get(i.product_id) ?? null) : null,
    })),
  };
}
