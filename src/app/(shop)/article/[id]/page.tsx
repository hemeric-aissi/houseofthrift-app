import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AddToCartButton } from "@/components/shop/add-to-cart-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { isInMyCart } from "@/lib/cart/queries";
import { CONDITION_LABELS, getProduct } from "@/lib/catalogue/queries";
import { formatFcfa } from "@/lib/money";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = await getProduct((await params).id);
  return { title: product?.name ?? "Article introuvable" };
}

export default async function ArticlePage({ params }: Props) {
  const product = await getProduct((await params).id);
  if (!product) notFound();

  return (
    <article className="flex flex-col gap-4">
      <Link href="/boutique" className="text-brown font-semibold">
        ‹ Retour à la boutique
      </Link>

      {product.imageUrls.length === 0 ? (
        <div className="rounded-ds bg-line text-muted flex aspect-[4/5] items-center justify-center">
          Photo à venir
        </div>
      ) : (
        <ul className="-mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5">
          {product.imageUrls.map((url, i) => (
            <li
              key={url}
              className="rounded-ds bg-line relative aspect-[4/5] w-full shrink-0 snap-center overflow-hidden"
            >
              <Image
                src={url}
                alt={`${product.name}, photo ${i + 1} sur ${product.imageUrls.length}`}
                fill
                priority={i === 0}
                sizes="(max-width: 448px) 100vw, 448px"
                className="object-cover"
              />
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-wrap gap-2">
        {product.sold ? (
          <Badge tone="sold">Vendu</Badge>
        ) : (
          <Badge tone="unique">Pièce unique</Badge>
        )}
        <Badge tone="good">{CONDITION_LABELS[product.condition]}</Badge>
      </div>
      <h1 className="font-display text-5xl leading-none uppercase">{product.name}</h1>
      <div className="flex items-baseline justify-between">
        <p className="text-xl font-bold">{formatFcfa(product.priceFcfa)}</p>
        <p className="text-muted font-semibold">Taille {product.size}</p>
      </div>
      <hr className="border-line" />
      {product.description && <p className="text-muted">{product.description}</p>}

      {product.sold ? (
        <Button disabled>Pièce vendue</Button>
      ) : (
        <AddToCartButton productId={product.id} inCart={await isInMyCart(product.id)} />
      )}
    </article>
  );
}
