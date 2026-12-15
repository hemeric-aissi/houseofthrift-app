import { getUser } from "@/lib/auth/guards";
import { CONDITION_LABELS, publicImageUrl, type Condition } from "@/lib/catalogue/queries";
import { createClient } from "@/lib/supabase/server";

export type CartItem = {
  productId: string;
  name: string;
  size: string;
  conditionLabel: string;
  priceFcfa: number;
  imageUrl: string | null;
  reservedUntil: string;
};

type Row = {
  reserved_until: string;
  product: {
    id: string;
    name: string;
    size: string;
    condition: Condition;
    price_fcfa: number;
    images: { path: string; position: number }[];
  } | null;
};

/** Panier de l'utilisateur connecté ; les réservations expirées sont ignorées. */
export async function getCart(): Promise<{ loggedIn: boolean; items: CartItem[] }> {
  const user = await getUser();
  if (!user) return { loggedIn: false, items: [] };

  const supabase = await createClient();
  const { data } = await supabase
    .from("cart_items")
    .select(
      "reserved_until, product:products(id, name, size, condition, price_fcfa, images:product_images(path, position))",
    )
    .gt("reserved_until", new Date().toISOString())
    .order("created_at")
    .returns<Row[]>();

  const items = (data ?? []).flatMap((r) => {
    if (!r.product) return [];
    const first = [...r.product.images].sort((a, b) => a.position - b.position)[0];
    return [
      {
        productId: r.product.id,
        name: r.product.name,
        size: r.product.size,
        conditionLabel: CONDITION_LABELS[r.product.condition],
        priceFcfa: r.product.price_fcfa,
        imageUrl: first ? publicImageUrl(first.path) : null,
        reservedUntil: r.reserved_until,
      },
    ];
  });
  return { loggedIn: true, items };
}

export async function isInMyCart(productId: string): Promise<boolean> {
  const user = await getUser();
  if (!user) return false;
  const supabase = await createClient();
  const { data } = await supabase
    .from("cart_items")
    .select("product_id")
    .eq("product_id", productId)
    .gt("reserved_until", new Date().toISOString())
    .maybeSingle();
  return !!data;
}
