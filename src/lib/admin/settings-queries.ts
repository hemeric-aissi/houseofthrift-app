import { createClient } from "@/lib/supabase/server";

export type AdminZone = { id: string; name: string; feeFcfa: number; active: boolean };
export type AdminShop = { address: string; openingHours: string; phone: string };

export async function getAdminZones(): Promise<AdminZone[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("delivery_zones")
    .select("id, name, fee_fcfa, active")
    .order("position")
    .order("name");
  return (data ?? []).map((z) => ({
    id: z.id,
    name: z.name,
    feeFcfa: z.fee_fcfa,
    active: z.active,
  }));
}

export async function getAdminShop(): Promise<AdminShop> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("shop_settings")
    .select("address, opening_hours, phone")
    .maybeSingle();
  return {
    address: data?.address ?? "",
    openingHours: data?.opening_hours ?? "",
    phone: data?.phone ?? "",
  };
}
