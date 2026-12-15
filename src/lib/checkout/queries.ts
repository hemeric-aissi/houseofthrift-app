import { createClient } from "@/lib/supabase/server";

export type DeliveryZone = { id: string; name: string; feeFcfa: number };
export type ShopInfo = { address: string; openingHours: string };

export async function getActiveZones(): Promise<DeliveryZone[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("delivery_zones")
    .select("id, name, fee_fcfa")
    .eq("active", true)
    .order("position")
    .order("name");
  return (data ?? []).map((z) => ({ id: z.id, name: z.name, feeFcfa: z.fee_fcfa }));
}

export async function getShopInfo(): Promise<ShopInfo> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("shop_settings")
    .select("address, opening_hours")
    .maybeSingle();
  return { address: data?.address ?? "", openingHours: data?.opening_hours ?? "" };
}

export async function getProfileContact(userId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select("full_name, phone")
    .eq("id", userId)
    .maybeSingle();
  return { fullName: data?.full_name ?? "", phone: data?.phone ?? "" };
}
