"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/guards";
import { createClient } from "@/lib/supabase/server";
import { parsePrice } from "./product-schema";
import { shopSchema, zoneSchema, type ShopInput, type ZoneInput } from "./settings-schema";

export type SettingsResult = { error?: string; fieldErrors?: Record<string, string> };

function refresh() {
  revalidatePath("/admin/parametres");
  revalidatePath("/commande");
  revalidatePath("/", "layout");
}

function fieldErrors(error: z.ZodError): SettingsResult {
  const out: Record<string, string> = {};
  for (const issue of error.issues) out[String(issue.path[0] ?? "form")] ??= issue.message;
  return { error: "Vérifiez les champs", fieldErrors: out };
}

// Création si pas d'id, modification sinon.
export async function saveZone(input: ZoneInput): Promise<SettingsResult> {
  await requireAdmin();
  const parsed = zoneSchema.safeParse(input);
  if (!parsed.success) return fieldErrors(parsed.error);
  const { id, name, fee, active } = parsed.data;
  const supabase = await createClient();
  const fields = { name, fee_fcfa: parsePrice(fee), active };

  if (id) {
    const { error } = await supabase.from("delivery_zones").update(fields).eq("id", id);
    if (error) return { error: "Impossible d'enregistrer la zone (nom déjà utilisé ?)" };
  } else {
    const { data: last } = await supabase
      .from("delivery_zones")
      .select("position")
      .order("position", { ascending: false })
      .limit(1)
      .maybeSingle();
    const { error } = await supabase
      .from("delivery_zones")
      .insert({ ...fields, position: (last?.position ?? 0) + 1 });
    if (error) return { error: "Impossible d'ajouter la zone (nom déjà utilisé ?)" };
  }
  refresh();
  return {};
}

// Les commandes passées gardent le nom et le tarif de la zone (copie sur la commande).
export async function deleteZone(id: string): Promise<SettingsResult> {
  await requireAdmin();
  if (!z.string().uuid().safeParse(id).success) return { error: "Zone introuvable" };
  const supabase = await createClient();
  const { error } = await supabase.from("delivery_zones").delete().eq("id", id);
  if (error) return { error: "Impossible de supprimer la zone" };
  refresh();
  return {};
}

export async function saveShop(input: ShopInput): Promise<SettingsResult> {
  await requireAdmin();
  const parsed = shopSchema.safeParse(input);
  if (!parsed.success) return fieldErrors(parsed.error);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("shop_settings")
    .update({
      address: parsed.data.address,
      opening_hours: parsed.data.openingHours,
      phone: parsed.data.phone,
    })
    .eq("id", true)
    .select("id");
  if (error || !data?.length) return { error: "Impossible d'enregistrer la boutique" };
  refresh();
  return {};
}
