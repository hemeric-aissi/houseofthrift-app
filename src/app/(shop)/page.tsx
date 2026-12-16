import Image from "next/image";
import { ButtonLink } from "@/components/ui/button";
import { ProductCard } from "@/components/ui/product-card";
import { getProducts } from "@/lib/catalogue/queries";

export default async function Home() {
  const products = await getProducts({}, 4);

  return (
    <div className="flex flex-col gap-6">
      <div className="text-brown flex justify-between text-xs font-bold tracking-widest uppercase">
        <p>Friperie au Bénin</p>
        <p>01 / Le drop</p>
      </div>
      <h1 className="font-display text-5xl leading-none uppercase">Le style se chine.</h1>
      <p className="text-muted">
        Des vêtements de seconde main choisis un à un. Chaque pièce existe en un seul exemplaire.
      </p>
      <Image
        src="/images/hero.png"
        alt="Une cliente souriante en veste en jean dans la boutique House of Thrift"
        width={350}
        height={270}
        priority
        sizes="(max-width: 480px) 100vw, 480px"
        className="rounded-ds h-auto w-full object-cover"
      />
      <ButtonLink href="/boutique">Découvrir les pièces →</ButtonLink>

      <hr className="border-line" />
      <div className="text-brown flex justify-between text-xs font-bold tracking-widest uppercase">
        <p>La sélection</p>
        <p>Édition 01</p>
      </div>
      <h2 className="font-display text-3xl uppercase">Dernières trouvailles</h2>
      {products.length === 0 ? (
        <p className="text-muted">Les premières pièces arrivent bientôt.</p>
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
    </div>
  );
}
