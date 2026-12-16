"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth/guards";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { IMAGE_PATH, parsePrice, productSchema, type ProductInput } from "./product-schema";

export type SaveProductResult = { error?: string; fieldErrors?: Record<string, string> };

// Création si l'identifiant n'existe pas, modification sinon. Le stock et le statut
// ne sont jamais modifiés ici : ils sont gérés par le panier et les commandes.
export async function saveProduct(input: ProductInput): Promise<SaveProductResult> {
  await requireAdmin();
  const parsed = productSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      fieldErrors[String(issue.path[0] ?? "form")] ??= issue.message;
    }
    return { error: "Vérifiez les champs du formulaire", fieldErrors };
  }
  const v = parsed.data;
  if (!v.images.every((p) => IMAGE_PATH.test(p) && p.startsWith(`${v.id}/`))) {
    return { error: "Photo invalide, réessayez de l'ajouter" };
  }

  const supabase = await createClient();
  const fields = {
    name: v.name,
    category_id: v.categoryId,
    size: v.size,
    condition: v.condition,
    price_fcfa: parsePrice(v.price),
    description: v.description,
  };

  const { data: existing } = await supabase
    .from("products")
    .select("id")
    .eq("id", v.id)
    .maybeSingle();
  const { error } = existing
    ? await supabase.from("products").update(fields).eq("id", v.id)
    : await supabase.from("products").insert({ id: v.id, ...fields });
  if (error) return { error: "Impossible d'enregistrer l'article" };

  const { data: before } = await supabase
    .from("product_images")
    .select("path")
    .eq("product_id", v.id);
  const { error: delError } = await supabase.from("product_images").delete().eq("product_id", v.id);
  if (delError) return { error: "Impossible d'enregistrer les photos" };
  const { error: imgError } = await supabase
    .from("product_images")
    .insert(v.images.map((path, position) => ({ product_id: v.id, path, position })));
  if (imgError) return { error: "Impossible d'enregistrer les photos" };

  const removed = (before ?? []).map((i) => i.path).filter((p) => !v.images.includes(p));
  if (removed.length > 0) {
    await createAdminClient().storage.from("product-images").remove(removed);
  }

  revalidatePath("/admin/articles");
  revalidatePath("/admin");
  revalidatePath("/boutique");
  revalidatePath(`/article/${v.id}`);
  return {};
}
