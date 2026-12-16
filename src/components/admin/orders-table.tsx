import Link from "next/link";
import type { AdminOrderRow } from "@/lib/admin/queries";
import { Badge } from "@/components/ui/badge";
import { formatFcfa } from "@/lib/money";
import { formatOrderDate, orderBadge } from "@/lib/orders/status";

export function OrdersTable({ rows }: { rows: AdminOrderRow[] }) {
  const th = "px-5 py-3 text-left text-xs font-bold tracking-widest uppercase text-brown";
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[42rem]">
        <thead className="bg-cream">
          <tr>
            <th className={th}>N°</th>
            <th className={th}>Client</th>
            <th className={th}>Date</th>
            <th className={th}>Total</th>
            <th className={th}>Paiement</th>
            <th className={th}>Statut</th>
            <th className={th}>
              <span className="sr-only">Ouvrir</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((o) => {
            const b = orderBadge(o.status, o.method);
            return (
              <tr key={o.id} className="border-line border-t">
                <td className="px-5 py-4 font-semibold">
                  <Link
                    href={`/admin/commandes/${o.id}`}
                    className="underline-offset-4 hover:underline"
                  >
                    {o.reference}
                  </Link>
                </td>
                <td className="px-5 py-4">{o.customer}</td>
                <td className="text-muted px-5 py-4">{formatOrderDate(o.createdAt)}</td>
                <td className="px-5 py-4 font-semibold">{formatFcfa(o.totalFcfa)}</td>
                <td className="px-5 py-4">{o.paymentLabel}</td>
                <td className="px-5 py-4">
                  <Badge tone={b.tone}>{b.label}</Badge>
                </td>
                <td className="px-5 py-4">
                  <Link
                    href={`/admin/commandes/${o.id}`}
                    aria-label={`Ouvrir la commande ${o.reference}`}
                    className="text-muted"
                  >
                    ›
                  </Link>
                </td>
              </tr>
            );
          })}
          {rows.length === 0 && (
            <tr className="border-line border-t">
              <td colSpan={7} className="text-muted px-5 py-6">
                Aucune commande pour le moment.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
