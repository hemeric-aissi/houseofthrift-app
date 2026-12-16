import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { z } from "zod";
import { PaymentForm } from "@/components/shop/payment-form";
import { requireUser } from "@/lib/auth/guards";
import { getOrderWithPayment } from "@/lib/payments/queries";

export const metadata: Metadata = { title: "Paiement" };

type Props = {
  params: Promise<{ orderId: string }>;
  searchParams: Promise<{ method?: string }>;
};

export default async function PaiementPage({ params, searchParams }: Props) {
  const { orderId } = await params;
  await requireUser(`/paiement/${orderId}`);
  const { order, items } = await getOrderWithPayment(orderId);
  if (order.status !== "awaiting_payment") redirect(`/confirmation/${orderId}`);

  const method = z
    .enum(["mtn_momo", "moov_money"])
    .catch("mtn_momo")
    .parse((await searchParams).method);

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-col gap-2">
        <p className="text-brown text-xs font-bold tracking-widest uppercase">Paiement / 02</p>
        <h1 className="font-display text-5xl leading-none uppercase">Mobile Money</h1>
        <p className="text-muted">Vérifiez l’opérateur et le numéro à débiter.</p>
      </header>
      <PaymentForm
        orderId={orderId}
        defaults={{ method, phone: order.contact_phone }}
        recap={{
          lines: items.map((i) => `${i.name} · Taille ${i.size}`),
          subtotal: order.subtotal_fcfa,
          fee: order.delivery_fee_fcfa,
          total: order.total_fcfa,
        }}
      />
    </div>
  );
}
