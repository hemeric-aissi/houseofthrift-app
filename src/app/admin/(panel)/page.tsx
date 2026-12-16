import type { Metadata } from "next";
import { OrdersTable } from "@/components/admin/orders-table";
import { ButtonLink } from "@/components/ui/button";
import { getDashboard } from "@/lib/admin/queries";
import { requireAdmin } from "@/lib/auth/guards";
import { formatFcfa } from "@/lib/money";

export const metadata: Metadata = { title: "Tableau de bord", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AdminHomePage() {
  await requireAdmin();
  const d = await getDashboard();
  const today = new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Africa/Porto-Novo",
  }).format(new Date());

  const stats = [
    { label: "Commandes à traiter", value: String(d.toProcess), hint: "À accepter ou à refuser" },
    {
      label: "Chiffre d’affaires du jour",
      value: formatFcfa(d.revenueTodayFcfa),
      hint: "Encaissements bruts",
    },
    { label: "Articles en stock", value: String(d.inStock), hint: "Références disponibles" },
    { label: "Articles vendus", value: String(d.sold), hint: "Sur le catalogue" },
  ];

  return (
    <>
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <p className="text-brown text-xs font-bold tracking-widest uppercase">Vue d’ensemble</p>
          <h1 className="font-display text-4xl leading-none uppercase lg:text-6xl">
            Tableau de bord
          </h1>
          <p className="text-muted">Suivez les ventes et les commandes de la boutique.</p>
        </div>
        <p className="rounded-ds border-line bg-surface border px-4 py-3 font-semibold">{today}</p>
      </header>

      <section aria-label="Indicateurs" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((s) => (
          <div
            key={s.label}
            className="rounded-ds border-line bg-surface flex flex-col gap-2 border p-5"
          >
            <p className="font-semibold">{s.label}</p>
            <p className="font-display text-4xl uppercase">{s.value}</p>
            <p className="text-muted text-sm">{s.hint}</p>
          </div>
        ))}
      </section>

      <section
        className="rounded-ds border-line bg-surface border"
        aria-label="Dernières commandes"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 p-5">
          <div>
            <h2 className="font-display text-2xl uppercase">Dernières commandes</h2>
            <p className="text-muted text-sm">
              Les 5 dernières commandes, de la plus récente à la plus ancienne.
            </p>
          </div>
          <ButtonLink href="/admin/commandes" variant="outline" className="w-auto px-5">
            Toutes les commandes
          </ButtonLink>
        </div>
        <OrdersTable rows={d.recent} />
      </section>
    </>
  );
}
