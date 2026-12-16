import type { Metadata } from "next";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { requireUser } from "@/lib/auth/guards";
import { formatFcfa } from "@/lib/money";
import { getMyOrders } from "@/lib/orders/queries";
import { formatOrderDate, orderBadge } from "@/lib/orders/status";

export const metadata: Metadata = { title: "Mes commandes" };

export default async function CommandesPage() {
  await requireUser("/compte/commandes");
  const orders = await getMyOrders();

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-col gap-2">
        <p className="text-brown text-xs font-bold tracking-widest uppercase">Espace client</p>
        <h1 className="font-display text-5xl leading-none uppercase">Mes commandes</h1>
        <p className="text-muted">Consultez le statut de vos commandes.</p>
      </header>

      <div className="flex items-baseline justify-between">
        <h2 className="text-brown text-xs font-bold tracking-widest uppercase">Historique</h2>
        <p className="text-brown text-xs font-bold tracking-widest uppercase">
          {orders.length} {orders.length > 1 ? "commandes" : "commande"}
        </p>
      </div>

      {orders.length === 0 ? (
        <p className="text-muted">Vous n’avez pas encore de commande.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {orders.map((o) => {
            const badge = orderBadge(o.status, o.method);
            return (
              <li key={o.id}>
                <Link
                  href={`/compte/commandes/${o.id}`}
                  className="rounded-ds border-line bg-surface flex items-center gap-3 border p-4"
                >
                  <span className="flex flex-1 flex-col gap-2">
                    <span className="flex items-center justify-between gap-2">
                      <span className="font-semibold">{o.reference}</span>
                      <Badge tone={badge.tone}>{badge.label}</Badge>
                    </span>
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="text-muted text-sm">{formatOrderDate(o.createdAt)}</span>
                      <span className="text-lg font-bold">{formatFcfa(o.totalFcfa)}</span>
                    </span>
                  </span>
                  <span aria-hidden className="text-muted">
                    ›
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      <ButtonLink href="/compte" variant="outline">
        Retour au compte
      </ButtonLink>
    </div>
  );
}
