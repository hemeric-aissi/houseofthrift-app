import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { requireUser } from "@/lib/auth/guards";
import { getShopInfo } from "@/lib/checkout/queries";
import { formatFcfa } from "@/lib/money";
import { getMyOrder } from "@/lib/orders/queries";
import {
  formatOrderDate,
  orderBadge,
  orderTimeline,
  PAYMENT_STATUS_LABEL,
} from "@/lib/orders/status";

export const metadata: Metadata = { title: "Détail de la commande" };
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ orderId: string }> };

const eyebrow = "text-brown text-xs font-bold tracking-widest uppercase";
const card = "rounded-ds border-line bg-surface flex flex-col gap-3 border p-4";

export default async function CommandeDetailPage({ params }: Props) {
  const { orderId } = await params;
  await requireUser(`/compte/commandes/${orderId}`);
  const { order, reference, items, paymentStatus } = await getMyOrder(orderId);
  if (order.status === "awaiting_payment") redirect(`/paiement/${orderId}`);

  const pickup = order.delivery_method === "pickup";
  const shop = pickup ? await getShopInfo() : null;
  const badge = orderBadge(order.status, order.delivery_method);
  const timeline = orderTimeline(order.status, order.delivery_method);

  return (
    <div className="flex flex-col gap-5">
      <Link href="/compte/commandes" className="text-brown font-semibold">
        ‹ Mes commandes
      </Link>

      <header className="flex flex-col gap-2">
        <p className={eyebrow}>Détail de commande</p>
        <h1 className="font-display text-5xl leading-none uppercase">{reference}</h1>
        <div className="flex items-center justify-between">
          <p className="text-muted">{formatOrderDate(order.created_at)}</p>
          <Badge tone={badge.tone}>{badge.label}</Badge>
        </div>
      </header>

      {order.status === "refused" && (
        <p role="status" className="rounded-ds border-danger text-danger border p-4 text-sm">
          Commande refusée{order.refusal_reason ? ` : ${order.refusal_reason}` : "."} Le paiement
          vous est remboursé.
        </p>
      )}
      {order.status === "cancelled" && (
        <p role="status" className="rounded-ds border-danger text-danger border p-4 text-sm">
          Commande annulée : une pièce n’était plus disponible. Le paiement vous est remboursé.
        </p>
      )}

      <section className={card} aria-label="Articles">
        <h2 className={eyebrow}>{items.length > 1 ? "Articles" : "Article"}</h2>
        {items.map((i) => (
          <div key={`${i.name}-${i.size}`} className="flex items-center gap-3">
            <div className="rounded-ds bg-cream relative h-20 w-16 shrink-0 overflow-hidden">
              {i.imageUrl && (
                <Image src={i.imageUrl} alt="" fill sizes="64px" className="object-cover" />
              )}
            </div>
            <div className="flex flex-col gap-1">
              <p className="font-semibold">{i.name}</p>
              <p className="text-muted text-sm">Taille {i.size} · Quantité : 1</p>
            </div>
          </div>
        ))}
        <div className="border-line flex items-baseline justify-between border-t pt-3">
          <span className="font-semibold">Total</span>
          <span className="text-lg font-bold">{formatFcfa(order.total_fcfa)}</span>
        </div>
      </section>

      <section className={card} aria-label="Réception et paiement">
        <h2 className={eyebrow}>Mode de réception</h2>
        <div>
          <p className="font-semibold">{pickup ? "Retrait en boutique" : "Livraison à Cotonou"}</p>
          <p className="text-muted">
            {pickup
              ? [shop?.address, shop?.openingHours].filter(Boolean).join(" · ")
              : [order.delivery_address, order.delivery_zone_name, order.delivery_landmark]
                  .filter(Boolean)
                  .join(" · ")}
          </p>
        </div>
        <div className="border-line border-t pt-3">
          <h2 className={eyebrow}>Paiement</h2>
          <p className="font-semibold">
            Mobile Money
            {paymentStatus ? ` · ${PAYMENT_STATUS_LABEL[paymentStatus]}` : ""}
          </p>
        </div>
      </section>

      {timeline && (
        <section className={card} aria-label="Suivi de la commande">
          <h2 className={eyebrow}>Suivi de la commande</h2>
          <ol className="flex flex-col gap-4">
            {timeline.map((s) => (
              <li key={s.label} className="flex items-center gap-3">
                <span
                  aria-hidden
                  className={`flex size-6 shrink-0 items-center justify-center rounded-full border text-xs ${
                    s.done ? "border-brown bg-brown text-white" : "border-line bg-surface"
                  }`}
                >
                  {s.done ? "✓" : ""}
                </span>
                <span className={`flex-1 ${s.done ? "font-semibold" : "text-muted"}`}>
                  {s.label}
                  {s.done && <span className="sr-only"> (étape atteinte)</span>}
                </span>
                <span className="text-muted text-sm">{s.hint}</span>
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}
