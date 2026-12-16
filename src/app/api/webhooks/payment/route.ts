import { NextResponse } from "next/server";
import { applyPaymentEvent } from "@/lib/payments/events";
import { getPaymentProvider } from "@/lib/payments";
import { InvalidSignatureError } from "@/lib/payments/types";

export const runtime = "nodejs";

// Seule source de vérité pour confirmer un paiement : jamais le navigateur.
export async function POST(request: Request) {
  const rawBody = await request.text();
  if (rawBody.length > 100_000) return new NextResponse(null, { status: 413 });

  const provider = getPaymentProvider();
  try {
    const event = provider.verifyWebhook(rawBody, request.headers);
    if (!event) return NextResponse.json({ received: true, ignored: true });
    const outcome = await applyPaymentEvent(provider.name, event);
    // Message fixe : les valeurs venant de l'agrégateur ne sont jamais écrites dans les logs.
    // Le paiement concerné est identifiable en base (statut refund_pending).
    if (outcome === "needs_refund") console.error("[paiement] remboursement requis");
    return NextResponse.json({ received: true });
  } catch (e) {
    if (e instanceof InvalidSignatureError) return new NextResponse(null, { status: 401 });
    console.error("[paiement] erreur webhook");
    // 500 : l'agrégateur réessaiera, et le traitement est idempotent.
    return new NextResponse(null, { status: 500 });
  }
}
