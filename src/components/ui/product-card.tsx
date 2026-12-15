import Image from "next/image";
import Link from "next/link";
import { formatFcfa } from "@/lib/money";
import { Badge } from "./badge";

export type ProductCardData = {
  id: string;
  name: string;
  size: string;
  priceFcfa: number;
  sold: boolean;
  imageUrl: string | null;
};

export function ProductCard({
  product,
  priority = false,
}: {
  product: ProductCardData;
  priority?: boolean;
}) {
  return (
    <Link
      href={`/article/${product.id}`}
      className="rounded-ds border-line bg-surface block overflow-hidden border"
    >
      <div className="bg-line relative aspect-[4/5]">
        {product.imageUrl ? (
          <Image
            src={product.imageUrl}
            alt={product.name}
            fill
            priority={priority}
            sizes="(max-width: 640px) 50vw, 25vw"
            className="object-cover"
          />
        ) : (
          <div className="text-muted flex h-full items-center justify-center text-sm">
            Photo à venir
          </div>
        )}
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
