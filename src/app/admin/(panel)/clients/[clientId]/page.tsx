import type { Metadata } from "next";
import Link from "next/link";
import { OrdersTable } from "@/components/admin/orders-table";
import { getAdminClient } from "@/lib/admin/client-queries";
import { requireAdmin } from "@/lib/auth/guards";
import { formatFcfa } from "@/lib/money";
import { formatOrderDate } from "@/lib/orders/status";

export const metadata: Metadata = { title: "Client", robots: { index: false } };
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ clientId: string }> };

export default async function AdminClientPage({ params }: Props) {
  await requireAdmin();
  const { clientId } = await params;
  const { client, orders } = await getAdminClient(clientId);

  const info = [
    ["E-mail", client.email ?? "—"],
    ["Téléphone", client.phone ?? "—"],
    ["Inscrit le", formatOrderDate(client.joinedAt)],
    ["Commandes", String(client.orderCount)],
    ["Total dépensé", formatFcfa(client.spentFcfa)],
  ];

  return (
    <>
      <Link href="/admin/clients" className="text-brown font-semibold">
        ‹ Retour aux clients
      </Link>
      <header className="flex flex-col gap-2">
        <p className="text-brown text-xs font-bold tracking-widest uppercase">Relation client</p>
        <h1 className="font-display text-4xl leading-none uppercase lg:text-6xl">{client.name}</h1>
      </header>

      <section className="rounded-ds border-line bg-surface border p-6">
        <dl className="grid gap-6 sm:grid-cols-3 lg:grid-cols-5">
          {info.map(([label, value]) => (
            <div key={label}>
              <dt className="text-muted text-xs font-bold tracking-widest uppercase">{label}</dt>
              <dd className="mt-1 font-semibold break-words">{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="rounded-ds border-line bg-surface border">
        <h2 className="font-display p-6 text-3xl uppercase">Historique des commandes</h2>
        <OrdersTable rows={orders} />
      </section>
    </>
  );
}
