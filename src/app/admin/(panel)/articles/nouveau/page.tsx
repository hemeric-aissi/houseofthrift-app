import type { Metadata } from "next";
import Link from "next/link";
import { ProductForm } from "@/components/admin/product-form";
import { getAllCategories } from "@/lib/admin/product-queries";
import { requireAdmin } from "@/lib/auth/guards";

export const metadata: Metadata = { title: "Ajouter un article", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function NewProductPage() {
  await requireAdmin();
  const categories = await getAllCategories();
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
          Ajouter un article
        </h1>
        <p className="text-muted">Préparez une fiche pour une nouvelle pièce de seconde main.</p>
      </header>
      <ProductForm categories={categories} />
    </>
  );
}
