import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { ORDER_ROW_SELECT, toOrderRow, type AdminOrderRow } from "./queries";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Commandes comptées dans les statistiques : payées et non refusées.
const COUNTED = ["pending", "accepted", "shipping", "delivered"];

export type AdminClientRow = {
  id: string;
  name: string;
  phone: string | null;
  joinedAt: string;
  orderCount: number;
  spentFcfa: number;
  lastOrderAt: string | null;
};

export async function getAdminClients(): Promise<AdminClientRow[]> {
  const supabase = await createClient();
  const [{ data: profiles }, { data: orders }] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, full_name, phone, created_at")
      .eq("role", "customer")
      .order("created_at", { ascending: false }),
    supabase.from("orders").select("user_id, status, total_fcfa, created_at").in("status", COUNTED),
  ]);

  const stats = new Map<string, { count: number; spent: number; last: string }>();
  for (const o of orders ?? []) {
    const s = stats.get(o.user_id) ?? { count: 0, spent: 0, last: "" };
    s.count += 1;
    s.spent += o.total_fcfa;
    if (o.created_at > s.last) s.last = o.created_at;
    stats.set(o.user_id, s);
  }

  return (profiles ?? []).map((p) => {
    const s = stats.get(p.id);
    return {
      id: p.id,
      name: p.full_name || "Sans nom",
      phone: p.phone,
      joinedAt: p.created_at,
      orderCount: s?.count ?? 0,
      spentFcfa: s?.spent ?? 0,
      lastOrderAt: s?.last || null,
    };
  });
}

export async function getAdminClient(id: string): Promise<{
  client: AdminClientRow & { email: string | null };
  orders: AdminOrderRow[];
}> {
  if (!UUID.test(id)) notFound();
  const supabase = await createClient();
  const { data: profile } = await supabase
    .from("profiles")
    .select("id, full_name, phone, created_at")
    .eq("id", id)
    .eq("role", "customer")
    .maybeSingle();
  if (!profile) notFound();

  const [{ data: raw }, { data: auth }] = await Promise.all([
    supabase
      .from("orders")
      .select(ORDER_ROW_SELECT)
      .eq("user_id", id)
      .neq("status", "awaiting_payment")
      .order("created_at", { ascending: false }),
    createAdminClient().auth.admin.getUserById(id),
  ]);
  const orders = ((raw ?? []) as unknown as Parameters<typeof toOrderRow>[0][]).map(toOrderRow);
  const counted = orders.filter((o) => COUNTED.includes(o.status));

  return {
    client: {
      id: profile.id,
      name: profile.full_name || "Sans nom",
      phone: profile.phone,
      joinedAt: profile.created_at,
      orderCount: counted.length,
      spentFcfa: counted.reduce((sum, o) => sum + o.totalFcfa, 0),
      lastOrderAt: counted[0]?.createdAt ?? null,
      email: auth.user?.email ?? null,
    },
    orders,
  };
}
