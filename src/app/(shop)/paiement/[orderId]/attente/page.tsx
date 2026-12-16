import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { WaitingPanel } from "@/components/shop/waiting-panel";
import { requireUser } from "@/lib/auth/guards";
import { formatFcfa } from "@/lib/money";
import { isMockProvider } from "@/lib/payments";
import { getOrderWithPayment } from "@/lib/payments/queries";
import { METHOD_LABEL } from "@/lib/payments/schemas";

export const metadata: Metadata = { title: "Paiement en attente" };
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ orderId: string }> };

export default async function AttentePage({ params }: Props) {
  const { orderId } = await params;
  await requireUser(`/paiement/${orderId}/attente`);
  const { order, payment } = await getOrderWithPayment(orderId);

  if (!payment) redirect(`/paiement/${orderId}`);
  if (payment.status === "paid" || payment.status === "refund_pending") {
    redirect(`/confirmation/${orderId}`);
  }
  if (!payment.live) {
    redirect(`/paiement/${orderId}/echec`);
  }

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-col gap-2">
        <p className="text-brown text-xs font-bold tracking-widest uppercase">Paiement / 03</p>
        <h1 className="font-display text-5xl leading-none uppercase">Paiement en attente</h1>
      </header>

      <section className="rounded-ds border-line bg-surface flex flex-col gap-4 border p-4">
        <h2 className="font-semibold">Validez le paiement sur votre téléphone</h2>
        <p className="text-muted">
          Une demande a été envoyée au numéro se terminant par{" "}
          <strong className="text-ink">{payment.phone_last4}</strong>.
        </p>
        <div className="border-line flex items-center justify-between border-b pb-4">
          <span className="text-muted text-sm">Opérateur</span>
          <span className="font-semibold">{METHOD_LABEL[payment.method]}</span>
        </div>
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-brown text-xs font-bold tracking-widest uppercase">Temps restant</p>
            <p className="text-muted text-sm">2 minutes maximum</p>
          </div>
        </div>
        <WaitingPanel
          paymentId={payment.id}
          expiresAt={payment.expires_at}
          showSimulation={isMockProvider()}
        />
      </section>

      <div className="rounded-ds border-line bg-surface flex items-center justify-between border p-4">
        <span className="font-semibold">Montant à valider</span>
        <span className="text-lg font-bold">{formatFcfa(order.total_fcfa)}</span>
      </div>
    </div>
  );
}
