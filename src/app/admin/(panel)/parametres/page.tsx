import type { Metadata } from "next";
import { ShopForm } from "@/components/admin/shop-form";
import { ZoneManager } from "@/components/admin/zone-manager";
import { getAdminShop, getAdminZones } from "@/lib/admin/settings-queries";
import { requireAdmin } from "@/lib/auth/guards";

export const metadata: Metadata = { title: "Paramètres", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  await requireAdmin();
  const [zones, shop] = await Promise.all([getAdminZones(), getAdminShop()]);

  return (
    <>
      <header className="flex flex-col gap-2">
        <p className="text-brown text-xs font-bold tracking-widest uppercase">Configuration</p>
        <h1 className="font-display text-4xl leading-none uppercase lg:text-6xl">Paramètres</h1>
        <p className="text-muted">Livraison à Cotonou et informations de la boutique.</p>
      </header>

      <section className="rounded-ds border-line bg-surface border">
        <div className="p-6">
          <h2 className="font-display text-3xl uppercase">Zones de livraison</h2>
          <p className="text-muted mt-1">
            Livraison à Cotonou uniquement. Le tarif est appliqué à la commande selon la zone
            choisie.
          </p>
        </div>
        <ZoneManager zones={zones} />
      </section>

      <section className="rounded-ds border-line bg-surface border">
        <h2 className="font-display p-6 pb-0 text-3xl uppercase">Boutique</h2>
        <ShopForm shop={shop} />
      </section>
    </>
  );
}
