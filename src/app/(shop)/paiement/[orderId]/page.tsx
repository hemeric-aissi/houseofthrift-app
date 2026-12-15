import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ButtonLink } from "@/components/ui/button";
import { requireUser } from "@/lib/auth/guards";
import { formatFcfa } from "@/lib/money";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Paiement" };

type Props = { params: Promise<{ orderId: string }> };

// Espace réservé : le choix du moyen de paiement arrive à l'étape (f).
export default async function PaiementPage({ params }: Props) {
  const { orderId } = await params;
  await requireUser(`/paiement/${orderId}`);
  if (!/^[0-9a-f-]{36}$/i.test(orderId)) notFound();

  const supabase = await createClient();
  const { data: order } = await supabase
    .from("orders")
    .select("total_fcfa, status")
    .eq("id", orderId)
    .maybeSingle();
  if (!order) notFound();

  return (
    <div className="flex flex-col gap-5">
      <h1 className="font-display text-5xl leading-none uppercase">Paiement</h1>
      <p className="text-muted">
        Votre commande est créée. Total à régler :{" "}
        <strong className="text-ink">{formatFcfa(order.total_fcfa)}</strong>.
      </p>
      <p className="text-muted">Le paiement Mobile Money sera disponible très prochainement.</p>
      <ButtonLink href="/panier" variant="outline">
        Revenir au panier
      </ButtonLink>
    </div>
  );
}
