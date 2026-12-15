import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { CountdownBanner } from "@/components/shop/countdown-banner";
import { RemoveButton } from "@/components/shop/remove-button";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { CartIcon } from "@/components/ui/header";
import { getCart } from "@/lib/cart/queries";
import { formatFcfa } from "@/lib/money";

export const metadata: Metadata = { title: "Panier" };

export default async function PanierPage() {
  const { loggedIn, items } = await getCart();
  const subtotal = items.reduce((sum, i) => sum + i.priceFcfa, 0);
  const earliest = items.map((i) => i.reservedUntil).sort()[0];

  return (
    <div className="flex flex-col gap-5">
      <p className="text-brown text-xs font-bold tracking-widest uppercase">
        Panier / {items.length} pièce{items.length > 1 ? "s" : ""}
      </p>
      <h1 className="font-display text-5xl leading-none uppercase">Votre panier</h1>
      <p className="text-muted">
        {items.length > 0
          ? "Un seul exemplaire, sans choix de quantité."
          : "Retrouvez ici les pièces que vous souhaitez commander."}
      </p>
      <hr className="border-line" />

      {items.length === 0 ? (
        <section className="rounded-ds border-line bg-surface flex flex-col gap-4 border p-5">
          <div className="rounded-ds bg-cream text-brown flex size-13 items-center justify-center">
            <CartIcon />
          </div>
          <h2 className="font-display text-3xl uppercase">Le panier est vide</h2>
          <p className="text-muted">
            Il ne manque qu&apos;une trouvaille. Parcourez la sélection pour dénicher la vôtre.
          </p>
          <ButtonLink href="/boutique">Explorer la boutique</ButtonLink>
          {!loggedIn && (
            <Link href="/connexion?next=/panier" className="text-brown text-center font-semibold">
              Se connecter pour retrouver mon panier
            </Link>
          )}
        </section>
      ) : (
        <>
          <CountdownBanner reservedUntil={earliest} />

          <ul className="flex flex-col gap-4">
            {items.map((item) => (
              <li
                key={item.productId}
                className="rounded-ds border-line bg-surface flex flex-col gap-4 border p-4"
              >
                <div className="flex gap-4">
                  <div className="rounded-ds bg-line relative aspect-[4/5] w-20 shrink-0 overflow-hidden">
                    {item.imageUrl && (
                      <Image
                        src={item.imageUrl}
                        alt={item.name}
                        fill
                        sizes="80px"
                        className="object-cover"
                      />
                    )}
                  </div>
                  <div className="flex flex-col items-start gap-1">
                    <Badge tone="unique">Pièce unique</Badge>
                    <Link href={`/article/${item.productId}`} className="font-semibold">
                      {item.name}
                    </Link>
                    <p className="text-muted text-sm">
                      Taille {item.size} · {item.conditionLabel}
                    </p>
                    <p className="text-lg font-bold">{formatFcfa(item.priceFcfa)}</p>
                  </div>
                </div>
                <hr className="border-line" />
                <RemoveButton productId={item.productId} />
              </li>
            ))}
          </ul>

          <section className="rounded-ds border-line bg-surface flex flex-col gap-3 border p-4">
            <p className="text-brown text-xs font-bold tracking-widest uppercase">Récapitulatif</p>
            <div className="flex justify-between">
              <span className="text-muted">Sous-total</span>
              <span className="font-semibold">{formatFcfa(subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted">Mode de réception</span>
              <span className="font-semibold">À choisir</span>
            </div>
            <hr className="border-line" />
            <div className="flex justify-between text-lg font-bold">
              <span>Total hors livraison</span>
              <span>{formatFcfa(subtotal)}</span>
            </div>
            <p className="text-muted text-sm">Paiement par Mobile Money.</p>
          </section>

          <ButtonLink href="/commande">Passer commande →</ButtonLink>
          <ButtonLink href="/boutique" variant="outline">
            Continuer à chiner
          </ButtonLink>
        </>
      )}
    </div>
  );
}
