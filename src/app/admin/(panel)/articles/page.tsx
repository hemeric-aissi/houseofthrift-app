import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { getAdminProducts } from "@/lib/admin/product-queries";
import { requireAdmin } from "@/lib/auth/guards";
import { formatFcfa } from "@/lib/money";

export const metadata: Metadata = { title: "Articles", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AdminProductsPage() {
  await requireAdmin();
  const { rows, available, sold } = await getAdminProducts();

  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-2">
          <p className="text-brown text-xs font-bold tracking-widest uppercase">
            Gestion du catalogue
          </p>
          <h1 className="font-display text-4xl leading-none uppercase lg:text-6xl">Articles</h1>
          <p className="text-muted">Suivez le stock et la disponibilité de chaque pièce unique.</p>
        </div>
        <ButtonLink href="/admin/articles/nouveau" className="w-auto">
          + Ajouter un article
        </ButtonLink>
      </header>

      <section className="rounded-ds border-line bg-surface border">
        <div className="flex items-center justify-between p-6">
          <h2 className="font-display text-3xl uppercase">Catalogue</h2>
          <p className="text-muted text-sm">
            <strong className="text-ink">{available}</strong> disponibles ·{" "}
            <strong className="text-ink">{sold}</strong> vendus
          </p>
        </div>
        {rows.length === 0 ? (
          <p className="text-muted border-line border-t p-6">Aucun article pour le moment.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[40rem] text-left">
              <thead className="bg-cream text-muted text-xs tracking-widest uppercase">
                <tr>
                  <th className="px-6 py-3 font-bold">Article</th>
                  <th className="px-6 py-3 font-bold">Catégorie</th>
                  <th className="px-6 py-3 font-bold">Taille</th>
                  <th className="px-6 py-3 font-bold">Prix</th>
                  <th className="px-6 py-3 font-bold">Statut</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((p) => (
                  <tr key={p.id} className="border-line border-t">
                    <td className="px-6 py-4">
                      <Link
                        href={`/admin/articles/${p.id}`}
                        className="flex items-center gap-4 hover:underline"
                      >
                        <span className="rounded-ds bg-cream relative block h-[60px] w-12 shrink-0 overflow-hidden">
                          {p.imageUrl && (
                            <Image
                              src={p.imageUrl}
                              alt=""
                              fill
                              sizes="48px"
                              className="object-cover"
                            />
                          )}
                        </span>
                        <span>
                          <span className="block font-semibold">{p.name}</span>
                          <span className="text-muted text-sm">{p.reference}</span>
                        </span>
                      </Link>
                    </td>
                    <td className="px-6 py-4">{p.categoryName ?? "—"}</td>
                    <td className="px-6 py-4 font-semibold">{p.size}</td>
                    <td className="px-6 py-4 font-semibold">{formatFcfa(p.priceFcfa)}</td>
                    <td className="px-6 py-4">
                      <Badge tone={p.sold ? "sold" : "good"}>
                        {p.sold ? "Vendu" : "Disponible"}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
