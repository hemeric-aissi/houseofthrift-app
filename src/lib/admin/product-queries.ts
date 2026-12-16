import { notFound } from "next/navigation";
import type { Condition } from "@/lib/catalogue/conditions";
import { publicImageUrl } from "@/lib/catalogue/queries";
import { createClient } from "@/lib/supabase/server";

export type AdminProductRow = {
  id: string;
  reference: string;
  name: string;
  categoryName: string | null;
  size: string;
  priceFcfa: number;
  sold: boolean;
  imageUrl: string | null;
};

type RawRow = {
  id: string;
  name: string;
  size: string;
  price_fcfa: number;
  status: "available" | "sold";
  category: { name: string } | null;
  images: { path: string; position: number }[];
};

export function productReference(id: string): string {
  return `HOT-${id.slice(0, 6).toUpperCase()}`;
}

export async function getAdminProducts(): Promise<{
  rows: AdminProductRow[];
  available: number;
  sold: number;
}> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("products")
    .select(
      "id, name, size, price_fcfa, status, category:categories(name), images:product_images(path, position)",
    )
    .order("created_at", { ascending: false });
  const rows = ((data ?? []) as unknown as RawRow[]).map((r) => {
    const first = [...r.images].sort((a, b) => a.position - b.position)[0];
    return {
      id: r.id,
      reference: productReference(r.id),
      name: r.name,
      categoryName: r.category?.name ?? null,
      size: r.size,
      priceFcfa: r.price_fcfa,
      sold: r.status === "sold",
      imageUrl: first ? publicImageUrl(first.path) : null,
    };
  });
  const sold = rows.filter((r) => r.sold).length;
  return { rows, available: rows.length - sold, sold };
}

export type AdminProductDetail = {
  id: string;
  name: string;
  categoryId: string;
  size: string;
  condition: Condition;
  priceFcfa: number;
  description: string;
  sold: boolean;
  images: { path: string; url: string }[];
};

export async function getAdminProduct(id: string): Promise<AdminProductDetail> {
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (!uuid.test(id)) notFound();
  const supabase = await createClient();
  const { data } = await supabase
    .from("products")
    .select(
      "id, name, description, size, price_fcfa, condition, category_id, status, images:product_images(path, position)",
    )
    .eq("id", id)
    .maybeSingle();
  if (!data) notFound();
  return {
    id: data.id,
    name: data.name,
    categoryId: data.category_id ?? "",
    size: data.size,
    condition: data.condition as Condition,
    priceFcfa: data.price_fcfa,
    description: data.description,
    sold: data.status === "sold",
    images: [...data.images]
      .sort((a, b) => a.position - b.position)
      .map((i) => ({ path: i.path, url: publicImageUrl(i.path) })),
  };
}

export async function getAllCategories(): Promise<{ id: string; name: string }[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("categories").select("id, name").order("position");
  return data ?? [];
}
