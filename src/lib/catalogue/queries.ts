import { createClient } from "@/lib/supabase/server";
import { escapeLike, PRICE_RANGES, type CatalogueFilters } from "./filters";

export type Condition = "neuf" | "tres_bon" | "bon" | "correct";

export const CONDITION_LABELS: Record<Condition, string> = {
  neuf: "Neuf",
  tres_bon: "Très bon état",
  bon: "Bon état",
  correct: "État correct",
};

export type CatalogueProduct = {
  id: string;
  name: string;
  description: string;
  size: string;
  priceFcfa: number;
  condition: Condition;
  sold: boolean;
  categoryName: string | null;
  imageUrls: string[];
};

export type Category = { name: string; slug: string };

type Row = {
  id: string;
  name: string;
  description: string;
  size: string;
  price_fcfa: number;
  condition: Condition;
  status: "available" | "sold";
  category: { name: string } | null;
  images: { path: string; position: number }[];
};

const COLUMNS =
  "id, name, description, size, price_fcfa, condition, status, category:categories(name), images:product_images(path, position)";

export function publicImageUrl(path: string): string {
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/product-images/${path}`;
}

function toProduct(r: Row): CatalogueProduct {
  return {
    id: r.id,
    name: r.name,
    description: r.description,
    size: r.size,
    priceFcfa: r.price_fcfa,
    condition: r.condition,
    sold: r.status === "sold",
    categoryName: r.category?.name ?? null,
    imageUrls: [...r.images]
      .sort((a, b) => a.position - b.position)
      .map((i) => publicImageUrl(i.path)),
  };
}

export async function getCategories(): Promise<Category[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("categories").select("name, slug").order("position");
  return data ?? [];
}

export async function getSizes(): Promise<string[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("products").select("size");
  return [...new Set((data ?? []).map((p) => p.size))].sort((a, b) => a.localeCompare(b, "fr"));
}

export async function getProducts(
  filters: CatalogueFilters = {},
  limit?: number,
): Promise<CatalogueProduct[]> {
  const supabase = await createClient();
  let query = supabase.from("products").select(COLUMNS);

  if (filters.taille) query = query.eq("size", filters.taille);
  if (filters.q) query = query.ilike("name", `%${escapeLike(filters.q)}%`);
  if (filters.prix) {
    const { min, max } = PRICE_RANGES[filters.prix];
    query = query.gte("price_fcfa", min);
    if (max !== null) query = query.lte("price_fcfa", max);
  }
  if (filters.categorie) {
    const { data: cat } = await supabase
      .from("categories")
      .select("id")
      .eq("slug", filters.categorie)
      .maybeSingle();
    if (!cat) return [];
    query = query.eq("category_id", cat.id);
  }

  // Disponibles d'abord (available < sold dans l'enum), puis les plus récents.
  query = query.order("status").order("created_at", { ascending: false });
  if (limit) query = query.limit(limit);

  const { data } = await query.returns<Row[]>();
  return (data ?? []).map(toProduct);
}

export async function getProduct(id: string): Promise<CatalogueProduct | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const supabase = await createClient();
  const { data } = await supabase
    .from("products")
    .select(COLUMNS)
    .eq("id", id)
    .returns<Row[]>()
    .maybeSingle();
  return data ? toProduct(data) : null;
}
