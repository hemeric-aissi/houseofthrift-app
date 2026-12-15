import type { Metadata } from "next";
import { FilterSheet } from "@/components/shop/filter-sheet";
import { ProductCard } from "@/components/ui/product-card";
import { parseFilters } from "@/lib/catalogue/filters";
import { getCategories, getProducts, getSizes } from "@/lib/catalogue/queries";

export const metadata: Metadata = { title: "Boutique" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function BoutiquePage({ searchParams }: Props) {
  const filters = parseFilters(await searchParams);
  const [products, sizes, categories] = await Promise.all([
    getProducts(filters),
    getSizes(),
    getCategories(),
  ]);
  const available = products.filter((p) => !p.sold).length;

  return (
    <div className="flex flex-col gap-6">
      <div className="text-brown flex justify-between text-xs font-bold tracking-widest uppercase">
        <p>La boutique</p>
        <p>Drop 01</p>
      </div>
      <h1 className="font-display text-5xl leading-none uppercase">Les trouvailles</h1>
      <p className="text-muted">Des pièces de seconde main à adopter, une seule fois chacune.</p>

      <FilterSheet sizes={sizes} categories={categories} current={filters} />

      <hr className="border-line" />
      <div className="text-brown flex justify-between text-xs font-bold tracking-widest uppercase">
        <p>Toutes les pièces</p>
        <p aria-live="polite">
          {available} disponible{available > 1 ? "s" : ""} / {products.length}
        </p>
      </div>

      {products.length === 0 ? (
        <p className="text-muted">Aucune pièce ne correspond à votre recherche.</p>
      ) : (
        <ul className="grid grid-cols-2 gap-3">
          {products.map((p, i) => (
            <li key={p.id}>
              <ProductCard
                priority={i < 2}
                product={{
                  id: p.id,
                  name: p.name,
                  size: p.size,
                  priceFcfa: p.priceFcfa,
                  sold: p.sold,
                  imageUrl: p.imageUrls[0] ?? null,
                }}
              />
            </li>
          ))}
        </ul>
      )}

      <section className="rounded-ds border-line bg-surface flex flex-col gap-2 border p-4">
        <p className="text-brown text-xs font-bold tracking-widest uppercase">
          Le principe de la maison
        </p>
        <h2 className="text-base font-bold">Une pièce, un exemplaire.</h2>
        <p className="text-muted text-sm">
          Les articles vendus restent visibles, mais ne peuvent plus être ajoutés au panier.
        </p>
      </section>
    </div>
  );
}
