import { orderReference } from "@/lib/payments/queries";
import { METHOD_LABEL } from "@/lib/payments/schemas";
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
