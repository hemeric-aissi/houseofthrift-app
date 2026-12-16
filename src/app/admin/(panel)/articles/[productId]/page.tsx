import type { Metadata } from "next";
import Link from "next/link";
import { ProductForm } from "@/components/admin/product-form";
import { Badge } from "@/components/ui/badge";
import { getAdminProduct, getAllCategories } from "@/lib/admin/product-queries";
import { requireAdmin } from "@/lib/auth/guards";

export const metadata: Metadata = { title: "Modifier un article", robots: { index: false } };
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ productId: string }> };

export default async function EditProductPage({ params }: Props) {
  await requireAdmin();
  const { productId } = await params;
  const [product, categories] = await Promise.all([getAdminProduct(productId), getAllCategories()]);
  return (
    <>
      <Link href="/admin/articles" className="text-brown font-semibold">
        ‹ Retour aux articles
      </Link>
      <header className="flex flex-col gap-2">
        <p className="text-brown text-xs font-bold tracking-widest uppercase">
          Gestion du catalogue
        </p>
        <h1 className="font-display text-4xl leading-none uppercase lg:text-6xl">
          Modifier un article
        </h1>
        <p>
          <Badge tone={product.sold ? "sold" : "good"}>
            {product.sold ? "Vendu" : "Disponible"}
          </Badge>
        </p>
      </header>
      <ProductForm
        editing
        productId={product.id}
        categories={categories}
        photos={product.images}
        defaults={{
          name: product.name,
          categoryId: product.categoryId,
          size: product.size,
          condition: product.condition,
          price: String(product.priceFcfa),
          description: product.description,
        }}
      />
    </>
  );
}
