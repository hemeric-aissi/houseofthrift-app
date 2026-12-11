import Image from "next/image";
import Link from "next/link";
import { formatFcfa } from "@/lib/money";
import { Badge } from "./badge";

export type ProductCardData = {
  slug: string;
  name: string;
  size: string;
  priceFcfa: number;
  sold: boolean;
  imageUrl: string;
};

export function ProductCard({ product }: { product: ProductCardData }) {
  return (
    <Link
      href={`/article/${product.slug}`}
      className="rounded-ds border-line bg-surface block overflow-hidden border"
    >
      <div className="bg-line relative aspect-[4/5]">
        <Image
          src={product.imageUrl}
          alt={product.name}
          fill
          sizes="(max-width: 640px) 50vw, 25vw"
          className="object-cover"
        />
        <div className="absolute top-3 left-3">
          {product.sold ? (
            <Badge tone="sold">Vendu</Badge>
          ) : (
            <Badge tone="unique">Pièce unique</Badge>
          )}
        </div>
      </div>
      <div className="flex flex-col gap-1 p-4">
        <h3 className="text-base font-semibold">{product.name}</h3>
        <p className="text-muted text-sm">Taille {product.size}</p>
        <p className="text-lg font-bold">{formatFcfa(product.priceFcfa)}</p>
      </div>
    </Link>
  );
}
