import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { OrderActions } from "@/components/admin/order-actions";
import { Badge } from "@/components/ui/badge";
import { getAdminOrder } from "@/lib/admin/queries";
import { requireAdmin } from "@/lib/auth/guards";
import { formatFcfa } from "@/lib/money";
import {
  formatOrderDate,
  orderBadge,
  type DeliveryMethod,
  type OrderStatus,
} from "@/lib/orders/status";
import { METHOD_LABEL } from "@/lib/payments/schemas";

export const metadata: Metadata = { title: "Détail de la commande", robots: { index: false } };
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ orderId: string }> };

const eyebrow = "text-brown text-xs font-bold tracking-widest uppercase";
const card = "rounded-ds border-line bg-surface flex flex-col gap-4 border p-6";
const cardTitle = "font-display text-2xl uppercase";

const PAYMENT_STATE: Record<string, string> = {
  pending: "En attente",
  paid: "Encaissé",
  failed: "Échoué",
  refund_pending: "Remboursement à effectuer",
  refunded: "Remboursé",
};

export default async function AdminOrderPage({ params }: Props) {
  const { orderId } = await params;
  await requireAdmin();
  const d = await getAdminOrder(orderId);
  const o = d.order;
  const status = o.status as OrderStatus;
  const method = o.delivery_method as DeliveryMethod;
  const badge = orderBadge(status, method);
  const pickup = method === "pickup";

  return (
    <>
      <Link href="/admin/commandes" className="text-brown font-semibold">
        ‹ Retour aux commandes
      </Link>

      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <p className={eyebrow}>Détail de commande</p>
          <h1 className="font-display text-4xl leading-none uppercase lg:text-6xl">
            {d.reference}
          </h1>
          <p className="text-muted">{formatOrderDate(o.created_at)}</p>
        </div>
        <div className="flex flex-wrap items-start gap-4">
          <OrderActions
            orderId={o.id}
            reference={d.reference}
            status={status}
            method={method}
            refundPending={d.payment?.status === "refund_pending"}
          />
          <Badge tone={badge.tone}>{badge.label}</Badge>
        </div>
      </header>

      {o.refusal_reason && (
        <p role="status" className="rounded-ds border-danger text-danger border p-4">
          Motif du refus : {o.refusal_reason}
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-6">
          <section className={`${card} grid gap-4 sm:grid-cols-2`} aria-label="Client et réception">
            <div className="flex flex-col gap-1">
              <h2 className={eyebrow}>Client</h2>
              <p className="font-semibold">{o.contact_name}</p>
              <p className="text-muted">{d.email}</p>
              <p className="text-muted">{o.contact_phone}</p>
            </div>
            <div className="flex flex-col gap-1">
              <h2 className={eyebrow}>Réception / Adresse</h2>
              <p>
                {pickup
                  ? `Retrait en boutique${d.shopAddress ? ` · ${d.shopAddress}` : ""}`
                  : `Livraison · ${[o.delivery_address, o.delivery_zone_name, o.delivery_landmark]
                      .filter(Boolean)
                      .join(" · ")}`}
              </p>
            </div>
          </section>

          <section className={card} aria-label="Articles">
            <h2 className={cardTitle}>Articles</h2>
            <ul className="divide-line divide-y">
              {d.items.map((i) => (
                <li key={`${i.name}-${i.size}`} className="flex items-center gap-4 py-3">
                  <div className="bg-cream relative h-16 w-12 shrink-0 overflow-hidden rounded">
                    {i.imageUrl && (
                      <Image src={i.imageUrl} alt="" fill sizes="48px" className="object-cover" />
                    )}
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold">{i.name}</p>
                    <p className="text-muted text-sm">Taille {i.size}</p>
                  </div>
                  <span className="text-muted">Qté 1</span>
                  <span className="font-bold">{formatFcfa(i.priceFcfa)}</span>
                </li>
              ))}
            </ul>
            <dl className="border-line flex flex-col gap-2 border-t pt-4">
              <div className="text-muted flex justify-between">
                <dt>Sous-total</dt>
                <dd>{formatFcfa(o.subtotal_fcfa)}</dd>
              </div>
              <div className="text-muted flex justify-between">
                <dt>Livraison</dt>
                <dd>{o.delivery_fee_fcfa === 0 ? "Gratuit" : formatFcfa(o.delivery_fee_fcfa)}</dd>
              </div>
              <div className="flex justify-between font-bold">
                <dt>Total de la commande</dt>
                <dd>{formatFcfa(o.total_fcfa)}</dd>
              </div>
            </dl>
          </section>
        </div>

        <div className="flex flex-col gap-6">
          <section className={card} aria-label="Paiement">
            <h2 className={cardTitle}>Paiement</h2>
            <div className="border-line flex justify-between border-b pb-3">
              <span className="font-semibold">Mobile Money</span>
              <span className="text-muted">
                {d.payment
                  ? (METHOD_LABEL[d.payment.method as keyof typeof METHOD_LABEL] ?? "—")
                  : "—"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted">État du paiement</span>
              <span className="font-semibold">
                {d.payment ? (PAYMENT_STATE[d.payment.status] ?? d.payment.status) : "—"}
              </span>
            </div>
          </section>

          <section className={card} aria-label="Historique">
            <h2 className={cardTitle}>Historique</h2>
            <ol className="flex flex-col gap-3">
              {d.history.map((h) => {
                const b = orderBadge(h.status as OrderStatus, method);
                return (
                  <li key={`${h.status}-${h.created_at}`}>
                    <p className="font-semibold">{b.label}</p>
                    <p className="text-muted text-sm">
                      {formatOrderDate(h.created_at)}
                      {h.note ? ` · ${h.note}` : ""}
                    </p>
                  </li>
                );
              })}
              {d.history.length === 0 && <li className="text-muted">Aucun événement.</li>}
            </ol>
          </section>
        </div>
      </div>
    </>
  );
}
