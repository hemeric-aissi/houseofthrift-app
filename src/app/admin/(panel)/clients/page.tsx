import type { Metadata } from "next";
import Link from "next/link";
import { getAdminClients } from "@/lib/admin/client-queries";
import { requireAdmin } from "@/lib/auth/guards";
import { formatFcfa } from "@/lib/money";
import { formatOrderDate } from "@/lib/orders/status";

export const metadata: Metadata = { title: "Clients", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AdminClientsPage() {
  await requireAdmin();
  const clients = await getAdminClients();
  const th = "px-6 py-3 text-left text-xs font-bold tracking-widest uppercase text-brown";

  return (
    <>
      <header className="flex flex-col gap-2">
        <p className="text-brown text-xs font-bold tracking-widest uppercase">Relation client</p>
        <h1 className="font-display text-4xl leading-none uppercase lg:text-6xl">Clients</h1>
        <p className="text-muted">Retrouvez les clientes et clients et leur historique d’achats.</p>
      </header>

      <section className="rounded-ds border-line bg-surface border">
        <div className="flex items-center justify-between p-6">
          <h2 className="font-display text-3xl uppercase">Liste des clients</h2>
          <p className="text-muted text-sm">
            <strong className="text-ink">{clients.length}</strong> inscrits
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[40rem]">
            <thead className="bg-cream">
              <tr>
                <th className={th}>Client</th>
                <th className={th}>Téléphone</th>
                <th className={th}>Commandes</th>
                <th className={th}>Total dépensé</th>
                <th className={th}>Dernière commande</th>
              </tr>
            </thead>
            <tbody>
              {clients.map((c) => (
                <tr key={c.id} className="border-line border-t">
                  <td className="px-6 py-4 font-semibold">
                    <Link
                      href={`/admin/clients/${c.id}`}
                      className="underline-offset-4 hover:underline"
                    >
                      {c.name}
                    </Link>
                  </td>
                  <td className="px-6 py-4">{c.phone ?? "—"}</td>
                  <td className="px-6 py-4">{c.orderCount}</td>
                  <td className="px-6 py-4 font-semibold">{formatFcfa(c.spentFcfa)}</td>
                  <td className="text-muted px-6 py-4">
                    {c.lastOrderAt ? formatOrderDate(c.lastOrderAt) : "—"}
                  </td>
                </tr>
              ))}
              {clients.length === 0 && (
                <tr className="border-line border-t">
                  <td colSpan={5} className="text-muted px-6 py-6">
                    Aucun client inscrit pour le moment.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
