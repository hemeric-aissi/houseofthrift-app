import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ButtonLink } from "@/components/ui/button";
import { requireUser } from "@/lib/auth/guards";
import { getShopInfo } from "@/lib/checkout/queries";
import { formatFcfa } from "@/lib/money";
import { isMockProvider } from "@/lib/payments";
import { getOrderWithPayment, orderReference } from "@/lib/payments/queries";

export const metadata: Metadata = { title: "Commande confirmée" };
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ orderId: string }> };

export default async function ConfirmationPage({ params }: Props) {
  const { orderId } = await params;
  await requireUser(`/confirmation/${orderId}`);
  const { order, items } = await getOrderWithPayment(orderId);

  // Seul le webhook fait passer la commande hors de « awaiting_payment ».
  if (order.status === "awaiting_payment") redirect(`/paiement/${orderId}`);

  const pickup = order.delivery_method === "pickup";
  const shop = pickup ? await getShopInfo() : null;
  const demo = isMockProvider();

  return (
    <div className="flex flex-col gap-5">
      <section className="rounded-ds bg-brown flex flex-col gap-4 p-6 text-white">
        <span className="rounded-ds text-brown flex size-12 items-center justify-center bg-white text-2xl">
          ✓
        </span>
        {demo && (
          <p className="text-xs font-bold tracking-widest uppercase">Commande de démonstration</p>
        )}
        <h1 className="font-display text-6xl leading-none uppercase">Merci !</h1>
        <p>
          Votre commande est confirmée.{" "}
          {demo ? "Le paiement Mobile Money est simulé : aucun débit réel." : "Nous la préparons."}
        </p>
      </section>

      <section className="rounded-ds border-line bg-surface flex flex-col gap-3 border p-4">
        <p className="text-brown text-xs font-bold tracking-widest uppercase">
          Référence / {orderReference(orderId)}
        </p>
        {items.map((i) => (
          <p key={`${i.name}-${i.size}`} className="font-semibold">
            {i.name} · Taille {i.size}
          </p>
        ))}
        <div className="flex justify-between">
          <span className="text-muted">Sous-total</span>
          <span className="font-semibold">{formatFcfa(order.subtotal_fcfa)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted">Frais de livraison</span>
          <span className="font-semibold">
            {order.delivery_fee_fcfa === 0 ? "Gratuit" : formatFcfa(order.delivery_fee_fcfa)}
          </span>
        </div>
        <div className="border-line flex items-baseline justify-between border-t pt-3">
          <span className="font-semibold">Total payé</span>
          <span className="text-lg font-bold">{formatFcfa(order.total_fcfa)}</span>
        </div>
        <div className="border-line border-t pt-3">
          <p className="text-brown text-xs font-bold tracking-widest uppercase">
            Mode de réception
          </p>
          <p className="font-semibold">{pickup ? "Retrait en boutique" : "Livraison à Cotonou"}</p>
          <p className="text-muted text-sm">
            {pickup
              ? [shop?.address, shop?.openingHours].filter(Boolean).join(" · ")
              : [order.delivery_zone_name, order.delivery_address].filter(Boolean).join(" · ")}
          </p>
        </div>
      </section>

      <ButtonLink href="/compte" variant="outline">
        Suivre ma commande
      </ButtonLink>
      <ButtonLink href="/">Revenir à l’accueil</ButtonLink>
    </div>
  );
}
