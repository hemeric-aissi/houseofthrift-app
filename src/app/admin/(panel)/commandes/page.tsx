import type { Metadata } from "next";
import Link from "next/link";
import { OrdersTable } from "@/components/admin/orders-table";
import { getAdminOrders, ORDER_TABS, parseTab } from "@/lib/admin/queries";
import { requireAdmin } from "@/lib/auth/guards";

export const metadata: Metadata = { title: "Commandes", robots: { index: false } };
export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ statut?: string }> };

export default async function AdminOrdersPage({ searchParams }: Props) {
  await requireAdmin();
  const tab = parseTab((await searchParams).statut);
  const rows = await getAdminOrders(tab);

  return (
    <>
      <header className="flex flex-col gap-2">
        <p className="text-brown text-xs font-bold tracking-widest uppercase">Gestion des ventes</p>
        <h1 className="font-display text-4xl leading-none uppercase lg:text-6xl">Commandes</h1>
        <p className="text-muted">
          Filtrez les commandes par statut et ouvrez les dossiers à traiter.
        </p>
      </header>

      <section className="rounded-ds border-line bg-surface border">
        <nav aria-label="Statut des commandes" className="flex flex-wrap gap-2 p-4">
          {(Object.keys(ORDER_TABS) as (keyof typeof ORDER_TABS)[]).map((key) => (
            <Link
              key={key}
              href={`/admin/commandes?statut=${key}`}
              aria-current={key === tab ? "page" : undefined}
              className={`rounded-ds flex h-10 min-w-32 items-center justify-center border px-4 font-semibold ${
                key === tab ? "border-brown bg-brown text-white" : "border-line text-brown"
              }`}
            >
              {ORDER_TABS[key].label}
            </Link>
          ))}
        </nav>
        <OrdersTable rows={rows} />
      </section>
      {tab === "a-traiter" && (
        <p className="text-muted text-sm">
          Les commandes à traiter ont un paiement encaissé. Ouvrez une commande pour l’accepter ou
          la refuser.
        </p>
      )}
    </>
  );
}
