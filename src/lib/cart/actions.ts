"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getUser } from "@/lib/auth/guards";
import { allow, TOO_MANY_REQUESTS } from "@/lib/security/rate-limit";
import { createClient } from "@/lib/supabase/server";
import { mapReserveError } from "./errors";

export type CartActionResult = { error?: string; added?: boolean };

const idSchema = z.string().uuid();

export async function addToCart(productId: string): Promise<CartActionResult> {
  const id = idSchema.safeParse(productId);
  if (!id.success) return { error: "Article introuvable" };

  const user = await getUser();
  if (!user) redirect(`/connexion?next=${encodeURIComponent(`/article/${id.data}`)}`);

  if (!(await allow("cart", user.id))) return { error: TOO_MANY_REQUESTS };

  const supabase = await createClient();
  // La réservation (verrou, stock, 15 min) est entièrement faite en base.
  const { error } = await supabase.rpc("reserve_product", { p_product_id: id.data });
  if (error) return { error: mapReserveError(error.message) };

  revalidatePath("/panier");
  revalidatePath(`/article/${id.data}`);
  return { added: true };
}

export async function removeFromCart(productId: string): Promise<CartActionResult> {
  const id = idSchema.safeParse(productId);
  if (!id.success) return { error: "Article introuvable" };

  const supabase = await createClient();
  // La RLS limite la suppression aux lignes du panier de l'utilisateur.
  const { error } = await supabase.from("cart_items").delete().eq("product_id", id.data);
  if (error) return { error: "Impossible de retirer l'article, réessayez" };

  revalidatePath("/panier");
  revalidatePath(`/article/${id.data}`);
  return {};
}
