import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ButtonLink } from "@/components/ui/button";
import { requireUser } from "@/lib/auth/guards";
import { formatFcfa } from "@/lib/money";
import { getOrderWithPayment } from "@/lib/payments/queries";
import { METHOD_LABEL } from "@/lib/payments/schemas";

export const metadata: Metadata = { title: "Paiement échoué" };
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ orderId: string }> };

export default async function EchecPage({ params }: Props) {
  const { orderId } = await params;
  await requireUser(`/paiement/${orderId}/echec`);
  const { order, payment } = await getOrderWithPayment(orderId);

  if (!payment) redirect(`/paiement/${orderId}`);
  if (payment.status === "paid" || payment.status === "refund_pending") {
    redirect(`/confirmation/${orderId}`);
  }
  if (payment.live) redirect(`/paiement/${orderId}/attente`);

  const other = payment.method === "mtn_momo" ? "moov_money" : "mtn_momo";

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-col gap-2">
        <p className="text-brown text-xs font-bold tracking-widest uppercase">Paiement / 03</p>
        <h1 className="font-display text-5xl leading-none uppercase">Paiement échoué</h1>
      </header>

      <section className="rounded-ds border-line bg-surface flex flex-col gap-4 border p-4">
        <p className="text-danger text-xs font-bold tracking-widest uppercase" role="alert">
          Paiement non validé
        </p>
        <p className="text-muted">
          La demande n’a pas été confirmée. Aucun montant n’a été débité.
        </p>
        <div className="border-line flex items-baseline justify-between border-t pt-4">
          <span className="font-semibold">Montant</span>
          <span className="text-lg font-bold">{formatFcfa(order.total_fcfa)}</span>
        </div>
        <div className="flex items-baseline justify-between">
          <span className="text-muted text-sm">Opérateur</span>
          <span className="font-semibold">{METHOD_LABEL[payment.method]}</span>
        </div>
      </section>

      <ButtonLink href={`/paiement/${orderId}?method=${payment.method}`}>Réessayer</ButtonLink>
      <ButtonLink href={`/paiement/${orderId}?method=${other}`} variant="outline">
        Changer de moyen de paiement
      </ButtonLink>
    </div>
  );
}
